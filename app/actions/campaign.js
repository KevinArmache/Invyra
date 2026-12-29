"use server";

import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/app/actions/auth";
import { PUBLIC_TEMPLATE_WHERE } from "@/lib/catalog/data";
import { buildAnnouncementEmail } from "@/lib/email/announcement-email";
import {
  countContactRecipients,
  findContactRecipients,
  findReachableContacts,
  getContactOrigins,
} from "@/lib/email/contact-audience";
import {
  GROUP_AUDIENCES,
  TECHNICAL_EMAIL_DOMAIN,
  blanksIn,
  normalizeCampaignInput,
  normalizeContactFilter,
  recipientsWhere,
} from "@/lib/email/campaign";
import { sendMail } from "@/lib/email/transport";
import { contactSubject, unsubscribeHeaders, unsubscribeUrl } from "@/lib/email/unsubscribe";
import { translate } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/server";
import { Refusal, refusable } from "@/lib/refusal";
import { templateLook } from "@/lib/templates/look";
import { toEditableConfig } from "@/lib/templates/validation";

// ──────────────────────────────────────────────
// E-mails d'annonce, à toute l'équipe (nouveau modèle, nouveauté) ou aux
// contacts invités, choisis selon leur origine
// (lib/email/contact-audience.js). Chaque action commence par vérifier le
// droit « campaign.send » : une server action est appelable depuis n'importe
// quel navigateur.
//
// L'envoi part par lots, appelés l'un après l'autre par la page d'envoi
// (CampaignSender) : une fonction serveur a une durée limitée, et Gmail
// limite le nombre d'e-mails par jour. Chaque destinataire garde son état
// en base ; un envoi interrompu reprend sans écrire deux fois à quelqu'un.
// ──────────────────────────────────────────────

/** Destinataires traités par appel : une dizaine de secondes d'envoi. */
const BATCH_SIZE = 10;

/** Pause entre deux e-mails, comme sendBulkInvitationEmails (Gmail). */
const PAUSE_MS = 300;

/**
 * Un destinataire resté « en cours » plus longtemps a été abandonné par une
 * fonction interrompue : il est repris.
 */
const STALE_MS = 10 * 60 * 1000;

const STATUSES = ["pending", "sending", "sent", "failed", "skipped"];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Erreurs qui touchent tout l'envoi et pas un destinataire : quota du jour
 * atteint, serveur SMTP injoignable ou identifiants refusés. L'envoi se met
 * en pause au lieu de marquer chaque destinataire en échec.
 *
 * @returns {"smtp" | "quota" | null}  gardé en base (`lastError`), écrit en
 *   toutes lettres par CampaignSender
 */
function blockingError(error) {
  const code = error?.code;
  if (["EAUTH", "ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS"].includes(code)) {
    return "smtp";
  }
  const details = `${error?.response ?? ""} ${error?.message ?? ""}`;
  if (
    [421, 450, 451, 452, 454, 550, 552, 554].includes(error?.responseCode) &&
    /quota|limit|rate|too many|exceeded/i.test(details)
  ) {
    return "quota";
  }
  return null;
}

/**
 * Le modèle annoncé, avec ce qu'il faut pour l'e-mail : nom, catégorie (en
 * français, comme l'e-mail) et photo principale. Seul un modèle public peut
 * être annoncé : sa page doit exister pour que le lien mène quelque part.
 */
async function templateForEmail(templateId) {
  if (!templateId) return null;
  const template = await prisma.template.findFirst({
    where: { id: templateId, ...PUBLIC_TEMPLATE_WHERE },
    select: { id: true, name: true, category: true, config: true },
  });
  if (!template) return null;

  return {
    id: template.id,
    name: template.name,
    categoryLabel: template.category
      ? translate(getDictionary("fr"), `common.categories.${template.category}`)
      : "",
    imageUrl: templateLook(toEditableConfig(template.config)).image || "",
  };
}

/**
 * @param {object} recipient  `subject` : qui le lien de désabonnement
 *   désigne (voir lib/email/unsubscribe.js) ; `eventTitle` : pour un contact
 *   invité, l'événement d'où vient son adresse
 */
function emailFor(campaign, template, recipient) {
  return buildAnnouncementEmail({
    name: recipient.name,
    email: recipient.email,
    subject: campaign.subject,
    preheader: campaign.preheader,
    heading: campaign.heading,
    message: campaign.message,
    ctaLabel: campaign.ctaLabel,
    ctaUrl: campaign.ctaUrl,
    template,
    unsubscribeUrl: unsubscribeUrl(recipient.subject),
    eventTitle: recipient.eventTitle,
  });
}

/** Saisie validée et modèle vérifié, pour l'aperçu, le test et le lancement. */
async function prepare(input) {
  const campaign = normalizeCampaignInput(input);
  const template = await templateForEmail(campaign.templateId);
  if (campaign.templateId && !template) {
    throw new Refusal("campaign_template");
  }
  return { campaign, template };
}

async function countByStatus(campaignId) {
  const rows = await prisma.emailCampaignRecipient.groupBy({
    by: ["status"],
    where: { campaignId },
    _count: { _all: true },
  });
  const counts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const row of rows) counts[row.status] = row._count._all;
  return counts;
}

// ─── Préparation ─────────────────────────────────────────────────────────────

/** Nombre de destinataires de chaque audience de groupe. */
export async function getAudienceCounts() {
  await requirePermission("campaign.send");
  const counts = await Promise.all(
    GROUP_AUDIENCES.map((audience) => prisma.user.count({ where: recipientsWhere(audience) })),
  );
  return Object.fromEntries(
    GROUP_AUDIENCES.map((audience, index) => [audience, counts[index]]),
  );
}

/**
 * Les contacts invités à qui l'on peut écrire : combien, et de quels
 * événements ils viennent.
 */
export async function getContactAudience() {
  await requirePermission("campaign.send");
  const [total, origins] = await Promise.all([
    countContactRecipients(normalizeContactFilter()),
    getContactOrigins(),
  ]);
  return { total, origins };
}

/** Nombre de contacts d'une origine, pendant que l'admin la choisit. */
export async function countContacts(filter) {
  await requirePermission("campaign.send");
  return countContactRecipients(normalizeContactFilter(filter));
}

/** Ce que le choix d'un destinataire montre d'un compte. */
const RECIPIENT_SELECT = {
  id: true,
  name: true,
  email: true,
  marketingEmails: true,
  suspended: true,
};

/**
 * Comptes à qui écrire individuellement, par nom ou adresse. Sans recherche,
 * les derniers inscrits. Les comptes désabonnés ou suspendus sont renvoyés
 * aussi, pour que l'admin voie pourquoi il ne peut pas les choisir.
 */
export async function searchRecipients(query) {
  await requirePermission("campaign.send");
  const needle = String(query ?? "").trim().slice(0, 100);
  return prisma.user.findMany({
    where: {
      NOT: { email: { endsWith: TECHNICAL_EMAIL_DOMAIN } },
      ...(needle && {
        OR: [
          { name: { contains: needle, mode: "insensitive" } },
          { email: { contains: needle, mode: "insensitive" } },
        ],
      }),
    },
    select: RECIPIENT_SELECT,
    orderBy: { createdAt: "desc" },
    take: 8,
  });
}

/** Un compte, pour préremplir le destinataire (?user=… depuis la liste des utilisateurs). */
export async function getRecipient(userId) {
  await requirePermission("campaign.send");
  if (typeof userId !== "string" || !userId || userId.length > 64) return null;
  return prisma.user.findFirst({
    where: { id: userId, NOT: { email: { endsWith: TECHNICAL_EMAIL_DOMAIN } } },
    select: RECIPIENT_SELECT,
  });
}

/** Modèles publics, ceux qu'un e-mail peut annoncer. Les plus récents d'abord. */
export async function getAnnounceableTemplates() {
  await requirePermission("campaign.send");
  return prisma.template.findMany({
    where: PUBLIC_TEMPLATE_WHERE,
    select: { id: true, name: true, category: true },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });
}

/**
 * La personne qui écrit, en destinataire de l'aperçu et du test. Pour un
 * e-mail aux contacts, le pied de page est le leur, avec un des événements
 * choisis.
 */
async function senderRecipient(session, input) {
  const recipient = { subject: session.userId, email: session.email, name: session.name };
  if (input?.audience !== "contacts") return recipient;
  const [origin] = await chosenOrigins(normalizeContactFilter(input.contactFilter));
  return { ...recipient, eventTitle: origin?.title };
}

/** Les événements d'un filtre de contacts ; tous, sans choix. */
async function chosenOrigins({ origins }) {
  const available = await getContactOrigins();
  return origins.length > 0
    ? available.filter((origin) => origins.includes(origin.key))
    : available;
}

/**
 * Rendu de l'e-mail pour l'aperçu. Il marche avant d'avoir choisi un
 * destinataire.
 */
export async function previewCampaign(input) {
  return refusable(async () => {
    const session = await requirePermission("campaign.send");
    const { campaign, template } = await prepare({ ...input, audience: "all" });
    const { subject, html } = emailFor(campaign, template, await senderRecipient(session, input));
    return { subject, html };
  });
}

/** Envoie l'e-mail à qui l'écrit, pour le vérifier dans une vraie messagerie. */
export async function sendCampaignTest(input) {
  return refusable(async () => {
    const session = await requirePermission("campaign.send");
    const { campaign, template } = await prepare({ ...input, audience: "all" });
    const { subject, text, html } = emailFor(
      campaign,
      template,
      await senderRecipient(session, input),
    );

    try {
      await sendMail({
        to: session.email,
        subject: `[Test] ${subject}`,
        text,
        html,
        headers: unsubscribeHeaders(session.userId),
      });
    } catch (error) {
      console.error("[Annonce] Test non envoyé :", error.message);
      throw new Refusal("mail_failed", { email: session.email });
    }
    return { email: session.email };
  });
}

// ─── Envoi ───────────────────────────────────────────────────────────────────

/** Destinataires d'un envoi. `userId` est vide pour un contact invité. */
async function findRecipients(audience, { recipientId, contactFilter }) {
  if (audience === "contacts") return findContactRecipients(contactFilter);

  const users = await prisma.user.findMany({
    where: recipientsWhere(audience, recipientId),
    select: { id: true, email: true, name: true },
    orderBy: { createdAt: "asc" },
  });
  return users.map(({ id, email, name }) => ({ userId: id, email, name }));
}

/**
 * Crée l'envoi et fige ses destinataires : un compte ou un contact ajouté
 * pendant l'envoi n'y entre pas, et chaque destinataire n'y figure qu'une
 * fois.
 */
export async function launchCampaign(input) {
  return refusable(async () => {
    const session = await requirePermission("campaign.send");
    const {
      campaign: { recipientId, contactFilter, ...campaign },
    } = await prepare(input);
    const blanks = blanksIn(campaign);
    if (blanks.length > 0) throw new Refusal("campaign_blanks", { blanks: blanks.join(", ") });

    const recipients = await findRecipients(campaign.audience, { recipientId, contactFilter });
    if (recipients.length === 0) {
      throw new Refusal(campaign.audience === "user" ? "campaign_opted_out" : "campaign_nobody");
    }
    // Les titres sont gardés, pas les clés : l'historique reste lisible même si
    // l'événement est supprimé.
    const origin = contactFilter && {
      source: contactFilter.source,
      events:
        contactFilter.origins.length > 0
          ? (await chosenOrigins(contactFilter)).map(({ title }) => title)
          : [],
    };

    const created = await prisma.$transaction(async (tx) => {
      const row = await tx.emailCampaign.create({
        data: {
          ...campaign,
          ...(origin && { contactFilter: origin }),
          status: "sending",
          total: recipients.length,
          createdById: session.userId,
        },
        select: { id: true },
      });
      await tx.emailCampaignRecipient.createMany({
        data: recipients.map((recipient) => ({ ...recipient, campaignId: row.id })),
        skipDuplicates: true,
      });
      return row;
    });

    return { id: created.id };
  });
}

/**
 * Envoie le lot suivant. La page d'envoi l'appelle en boucle jusqu'à
 * `done`, `paused`, ou un lot vide.
 *
 * @returns {Promise<{ status: string, processed: number, total: number, counts: Record<string, number>, done: boolean, paused: boolean, lastError: string | null }>}
 */
export async function sendCampaignBatch(campaignId) {
  await requirePermission("campaign.send");

  const campaign = await prisma.emailCampaign.findUnique({ where: { id: campaignId } });
  if (!campaign) return { error: "campaign_gone" };

  let processed = 0;
  let blocked = null;

  if (campaign.status !== "sent") {
    const template = await templateForEmail(campaign.templateId);
    const batch = await prisma.emailCampaignRecipient.findMany({
      where: {
        campaignId,
        OR: [
          { status: "pending" },
          { status: "sending", updatedAt: { lt: new Date(Date.now() - STALE_MS) } },
        ],
      },
      orderBy: { id: "asc" },
      take: BATCH_SIZE,
      include: { user: { select: { marketingEmails: true, suspended: true } } },
    });

    const toContacts = campaign.audience === "contacts";
    const contacts = toContacts
      ? await findReachableContacts(batch.map((recipient) => recipient.email))
      : null;

    for (const recipient of batch) {
      // Réservation : si un autre onglet a pris ce destinataire entre-temps,
      // son état ou sa date ont changé et rien n'est mis à jour.
      const claimed = await prisma.emailCampaignRecipient.updateMany({
        where: { id: recipient.id, status: recipient.status, updatedAt: recipient.updatedAt },
        data: { status: "sending" },
      });
      if (claimed.count !== 1) continue;
      processed++;

      // Désabonné, suspendu ou supprimé depuis le lancement : on n'écrit pas.
      const { user } = recipient;
      const contact = contacts?.get(recipient.email);
      const reachable = toContacts
        ? Boolean(contact)
        : Boolean(user && user.marketingEmails && !user.suspended);
      if (!reachable) {
        await prisma.emailCampaignRecipient.update({
          where: { id: recipient.id },
          data: { status: "skipped" },
        });
        continue;
      }

      const unsubscribeSubject = toContacts ? contactSubject(recipient.id) : recipient.userId;
      const { subject, text, html } = emailFor(campaign, template, {
        subject: unsubscribeSubject,
        email: recipient.email,
        name: recipient.name,
        eventTitle: contact?.eventTitle,
      });
      try {
        await sendMail({
          to: recipient.email,
          subject,
          text,
          html,
          headers: unsubscribeHeaders(unsubscribeSubject),
        });
        await prisma.emailCampaignRecipient.update({
          where: { id: recipient.id },
          data: { status: "sent", sentAt: new Date(), error: null },
        });
      } catch (error) {
        blocked = blockingError(error);
        if (blocked) {
          // Pas la faute du destinataire : il sera repris à la reprise.
          await prisma.emailCampaignRecipient.update({
            where: { id: recipient.id },
            data: { status: "pending" },
          });
          console.error("[Annonce] Envoi mis en pause :", error.message);
          break;
        }
        console.error(`[Annonce] Échec pour ${recipient.email} :`, error.message);
        await prisma.emailCampaignRecipient.update({
          where: { id: recipient.id },
          data: { status: "failed", error: String(error.message ?? error).slice(0, 500) },
        });
      }

      await sleep(PAUSE_MS);
    }
  }

  const counts = await countByStatus(campaignId);
  const remaining = counts.pending + counts.sending;
  const status = blocked ? "paused" : remaining === 0 ? "sent" : "sending";

  await prisma.emailCampaign.update({
    where: { id: campaignId },
    data: {
      status,
      sentCount: counts.sent,
      failedCount: counts.failed,
      lastError: blocked,
      ...(status === "sent" && !campaign.completedAt && { completedAt: new Date() }),
    },
  });

  return {
    status,
    processed,
    total: campaign.total,
    counts,
    done: status === "sent",
    paused: status === "paused",
    lastError: blocked,
  };
}

/** Pause demandée par l'admin, une fois le lot en cours terminé. */
export async function pauseCampaign(campaignId) {
  await requirePermission("campaign.send");
  await prisma.emailCampaign.updateMany({
    where: { id: campaignId, status: "sending" },
    data: { status: "paused" },
  });
  return { success: true };
}

/** Les destinataires en échec repassent en attente, pour un nouvel essai. */
export async function retryFailedRecipients(campaignId) {
  await requirePermission("campaign.send");
  const { count } = await prisma.emailCampaignRecipient.updateMany({
    where: { campaignId, status: "failed" },
    data: { status: "pending", error: null },
  });
  if (count > 0) {
    await prisma.emailCampaign.update({
      where: { id: campaignId },
      data: { status: "paused", failedCount: 0, lastError: null, completedAt: null },
    });
  }
  return { count };
}

// ─── Historique ──────────────────────────────────────────────────────────────

/** Les derniers envois, du plus récent au plus ancien. */
export async function getCampaigns() {
  await requirePermission("campaign.send");
  return prisma.emailCampaign.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      subject: true,
      audience: true,
      contactFilter: true,
      status: true,
      total: true,
      sentCount: true,
      failedCount: true,
      createdAt: true,
      completedAt: true,
      createdBy: { select: { name: true, email: true } },
      template: { select: { id: true, name: true } },
      // Pour un envoi à une personne : à qui.
      recipients: { take: 1, select: { name: true, email: true } },
    },
  });
}

/** Un envoi, son avancement et ses derniers échecs. */
export async function getCampaign(campaignId) {
  await requirePermission("campaign.send");
  if (typeof campaignId !== "string" || campaignId.length > 64) return null;

  const campaign = await prisma.emailCampaign.findUnique({
    where: { id: campaignId },
    include: {
      createdBy: { select: { name: true, email: true } },
      template: { select: { id: true, name: true } },
      recipients: { take: 1, select: { name: true, email: true } },
    },
  });
  if (!campaign) return null;

  const [counts, failures] = await Promise.all([
    countByStatus(campaignId),
    prisma.emailCampaignRecipient.findMany({
      where: { campaignId, status: "failed" },
      select: { id: true, email: true, error: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 50,
    }),
  ]);

  return { ...campaign, counts, failures };
}
