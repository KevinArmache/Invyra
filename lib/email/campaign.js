import { dotted } from "@/lib/i18n/typography";
import { safeUrl } from "@/lib/invitation/html";
import { Refusal } from "@/lib/refusal";
import { SITE_URL } from "@/lib/site";

/**
 * Règles des e-mails d'annonce envoyés depuis l'administration (voir
 * app/actions/campaign.js) : à qui ils partent, ce qu'un envoi peut
 * contenir, et le texte proposé pour annoncer un modèle.
 *
 * Module pur : le formulaire d'envoi (client) l'importe pour ses limites et
 * le texte prérempli ; les server actions pour valider et cibler.
 */

/** Audiences de groupe : toute l'équipe. */
export const GROUP_AUDIENCES = ["all"];

/**
 * Toutes les audiences : les groupes de comptes, une personne choisie
 * (`user`), ou les contacts invités (`contacts`), filtrés par origine.
 */
const AUDIENCES = [...GROUP_AUDIENCES, "user", "contacts"];

/** Comment un contact a été obtenu (Contact.source). */
export const CONTACT_SOURCES = ["link", "host"];

/**
 * Clé d'une origine de contacts : l'identifiant de l'événement, ou son titre
 * une fois qu'il est supprimé (la fiche n'a plus que lui).
 */
export const EVENT_PREFIX = "event:";
export const DELETED_PREFIX = "deleted:";

/** Événements qu'un même envoi peut combiner. */
const MAX_ORIGINS = 500;

/** Longueurs maximales des champs, reprises par le formulaire. */
export const CAMPAIGN_LIMITS = {
  subject: 150,
  preheader: 200,
  heading: 150,
  message: 5000,
  ctaLabel: 40,
  ctaUrl: 500,
};

/**
 * Comptes techniques des anciennes suppressions de compte : sans boîte mail
 * réelle, ils ne reçoivent jamais rien.
 */
export const TECHNICAL_EMAIL_DOMAIN = "@invyra.local";

/**
 * Filtre Prisma des destinataires : comptes actifs, qui acceptent les
 * annonces, avec une vraie adresse. Une personne choisie passe par les mêmes
 * conditions : écrire à un compte désabonné n'est pas permis non plus.
 *
 * @param {string} audience
 * @param {string} [recipientId]  le compte choisi, pour l'audience `user`
 */
export function recipientsWhere(audience, recipientId) {
  return {
    suspended: false,
    marketingEmails: true,
    NOT: { email: { endsWith: TECHNICAL_EMAIL_DOMAIN } },
    ...(audience === "user" && { id: recipientId || "" }),
  };
}

/** Texte sur une ligne : sujet, titre, libellé (pas de saut de ligne). */
function line(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

/** Texte libre : les paragraphes sont gardés, les espaces de fin retirés. */
function paragraphs(value) {
  return String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((row) => row.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Le formulaire borne déjà la saisie : ce refus n'arrive qu'à un collage. */
function checkLength(value, field) {
  const max = CAMPAIGN_LIMITS[field];
  if (value.length > max) throw new Refusal("campaign_too_long", { max });
}

/**
 * Lien du bouton : un chemin du site (« /templates/… ») devient une adresse
 * complète ; sinon, seule une adresse https est acceptée.
 */
function ctaHref(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (raw.startsWith("/") && !raw.startsWith("//")) return `${SITE_URL}${raw}`;
  return safeUrl(raw);
}

/**
 * Valide et nettoie un envoi saisi dans le formulaire.
 *
 * @returns {{ subject: string, preheader: string, heading: string, message: string, ctaLabel: string|null, ctaUrl: string|null, templateId: string|null, audience: string, recipientId: string|null, contactFilter: object|null }}
 *   `recipientId` n'est pas une colonne de l'envoi : la personne choisie
 *   devient son unique destinataire. `contactFilter` est l'origine choisie
 *   (normalizeContactFilter), pour l'audience `contacts`.
 * @throws {Refusal}  voir `errors.campaign_*`
 */
export function normalizeCampaignInput(input = {}) {
  const subject = line(input.subject);
  const preheader = line(input.preheader);
  const heading = line(input.heading);
  const message = paragraphs(input.message);
  const ctaLabel = line(input.ctaLabel);
  const ctaUrlRaw = String(input.ctaUrl ?? "").trim();

  if (!subject || !heading || !message) throw new Refusal("campaign_incomplete");

  checkLength(subject, "subject");
  checkLength(preheader, "preheader");
  checkLength(heading, "heading");
  checkLength(message, "message");
  checkLength(ctaLabel, "ctaLabel");
  checkLength(ctaUrlRaw, "ctaUrl");

  const ctaUrl = ctaHref(ctaUrlRaw);
  if (ctaUrlRaw && !ctaUrl) throw new Refusal("campaign_link");
  if (Boolean(ctaLabel) !== Boolean(ctaUrl)) throw new Refusal("campaign_button");

  const audience = AUDIENCES.includes(input.audience) ? input.audience : "all";
  const templateId = shortId(input.templateId);
  const recipientId = audience === "user" ? shortId(input.recipientId) : null;
  if (audience === "user" && !recipientId) throw new Refusal("campaign_person");

  return {
    subject,
    preheader,
    heading,
    message,
    ctaLabel: ctaLabel || null,
    ctaUrl: ctaUrl || null,
    templateId,
    audience,
    recipientId,
    contactFilter: audience === "contacts" ? normalizeContactFilter(input.contactFilter) : null,
  };
}

/**
 * Origine des contacts choisie dans le formulaire, nettoyée.
 *
 * @returns {{ source: "link" | "host" | null, origins: string[] }}
 *   `source` null : obtenus de toutes les façons ; `origins` vide : tous
 *   les événements
 */
export function normalizeContactFilter(input) {
  const origins = (Array.isArray(input?.origins) ? input.origins : [])
    .filter(
      (key) =>
        typeof key === "string" &&
        key.length <= 500 &&
        (key.startsWith(EVENT_PREFIX) || key.startsWith(DELETED_PREFIX)),
    )
    .slice(0, MAX_ORIGINS);
  return {
    source: CONTACT_SOURCES.includes(input?.source) ? input.source : null,
    origins: [...new Set(origins)],
  };
}

/**
 * Origine d'un envoi en toutes lettres, pour l'historique : « Mariage de
 * Grâce, Gala · Lien unique ».
 *
 * @param {{ source: string | null, events: string[] } | null} filter  EmailCampaign.contactFilter
 * @param {(key: string) => string} t
 */
export function describeContactFilter(filter, t) {
  const events = filter?.events ?? [];
  return dotted([
    events.length > 0 ? events.join(", ") : t("portal.campaigns.contacts_all_events"),
    filter?.source && t(`portal.admin.contacts_source_${filter.source}`),
  ]);
}

/** Identifiant de base (cuid ou uuid), sinon null. */
function shortId(value) {
  return typeof value === "string" && value.length <= 64 ? value || null : null;
}

/**
 * Texte proposé pour annoncer un modèle de la galerie. Le lien reste un
 * chemin : il devient une adresse complète à la validation (ctaHref).
 *
 * @param {{ id: string, name: string }} template
 */
export function templateAnnouncement(template) {
  const name = line(template?.name) || "Nouveau modèle";
  return {
    subject: `Nouveau modèle : ${name}`,
    preheader: `Découvrez ${name}, le dernier modèle de la galerie Invyra.`,
    heading: `${name} rejoint la galerie`,
    message: [
      `Nous venons d'ajouter un nouveau modèle à la galerie d'Invyra : ${name}.`,
      "Ouvrez-le pour voir ses couleurs, sa mise en page et ses animations, puis choisissez-le pour votre prochain événement. Textes, photos et musique se personnalisent en quelques minutes.",
    ].join("\n\n"),
    ctaLabel: "Découvrir le modèle",
    ctaUrl: `/templates/${template?.id ?? ""}`,
  };
}
