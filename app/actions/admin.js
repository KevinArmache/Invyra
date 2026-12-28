"use server";

import {
  ACCESS_METHODS,
  ACTIVATION_DAYS,
  activationUrl,
  findActivation,
  grantAccess,
  revokeAccess,
} from "@/lib/auth/access";
import { isConfigurable } from "@/lib/auth/permissions";
import { TEAM_ROLES, getRolePermissions, isActiveMember } from "@/lib/auth/session";
import { buildAccessEmail } from "@/lib/email/access-email";
import { sendMail } from "@/lib/email/transport";
import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import {
  CONTACT_SELECT,
  cleanContactQuery,
  contactView,
  contactsWhere,
} from "@/lib/guests/contacts";
import { requireAdmin, requirePermission } from "./auth";

// ─── Équipe (Admin seulement) ────────────────────────────────────────────────
//
// Personne ne s'inscrit : l'administrateur crée les accès des éditeurs, les
// renouvelle, les suspend et les supprime.
//
// Les refus attendus reviennent sous forme de code ({ error }), traduits par
// l'écran : en production, le message d'une exception n'atteint pas le
// navigateur.
//   "self"       action impossible sur son propre compte
//   "not_found"  compte supprimé entre-temps
//   "suspended"  compte à réactiver d'abord
//   "expired"    lien d'activation remplacé, utilisé ou expiré
//   "mail"       e-mail non envoyé
//   "unknown"    demande incomplète
// La création ajoute "name", "email", "phone" et "exists", avec le champ
// concerné (`field`).

const NAME_MAX = 120;
const EMAIL_MAX = 200;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Compte tel que l'affiche la fenêtre d'accès. */
const ACCESS_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  suspended: true,
};

/** Administrateurs en haut, éditeurs en dessous, comptes sans accès à la fin. */
function teamRank(user) {
  if (!isActiveMember(user)) return TEAM_ROLES.length;
  return TEAM_ROLES.indexOf(user.role);
}

/**
 * Tous les comptes, rangés par rôle puis du plus récent au plus ancien.
 * `pending` : la personne n'a pas encore choisi son mot de passe, son lien
 * d'activation attend (ou a expiré).
 */
export async function getAllUsers() {
  await requireAdmin();
  const users = await prisma.user.findMany({
    select: {
      ...ACCESS_SELECT,
      company: true,
      createdAt: true,
      legacyPassword: true,
      accounts: { where: { providerId: "credential" }, select: { id: true } },
      _count: { select: { events: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return users
    .map(({ legacyPassword, accounts, _count, ...user }) => ({
      ...user,
      eventCount: _count.events,
      pending: accounts.length === 0 && !legacyPassword,
    }))
    .sort((a, b) => teamRank(a) - teamRank(b));
}

/** Compte à modifier, sauf le sien : `{ user }` ou `{ error }`. */
async function otherAccount(userId, session) {
  if (typeof userId !== "string") return { error: "not_found" };
  if (userId === session.userId) return { error: "self" };
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: ACCESS_SELECT,
  });
  return user ? { user } : { error: "not_found" };
}

/**
 * Crée l'accès d'un éditeur. Le résultat (mot de passe ou lien d'activation)
 * n'est renvoyé qu'ici, une seule fois : la base n'en garde qu'une empreinte.
 *
 * @param {{ name: string, email: string, phone?: string, method: "link"|"password" }} input
 * @returns {Promise<{ error: string, field?: string } | { user: object } & Awaited<ReturnType<typeof grantAccess>>>}
 */
export async function createAccess(input) {
  await requireAdmin();
  const name = String(input?.name ?? "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
  const email = String(input?.email ?? "").trim().toLowerCase();
  const typedPhone = String(input?.phone ?? "").trim();
  const phone = normalizePhone(typedPhone);

  if (name.length < 2) return { error: "name", field: "name" };
  if (email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email)) {
    return { error: "email", field: "email" };
  }
  if (typedPhone && !phone) return { error: "phone", field: "phone" };
  if (!ACCESS_METHODS.includes(input?.method)) return { error: "unknown" };

  let user;
  try {
    user = await prisma.user.create({
      data: { name, email, phone, role: "editor" },
      select: ACCESS_SELECT,
    });
  } catch (error) {
    if (error?.code === "P2002") return { error: "exists", field: "email" };
    throw error;
  }
  return { user, ...(await grantAccess(user.id, input.method)) };
}

/**
 * Nouveau mot de passe ou nouveau lien pour un compte existant : mot de passe
 * oublié, lien expiré. Le lien précédent cesse de fonctionner ; un nouveau
 * mot de passe ferme aussi les sessions ouvertes.
 */
export async function renewAccess(userId, method) {
  const session = await requireAdmin();
  if (!ACCESS_METHODS.includes(method)) return { error: "unknown" };
  const { user, error } = await otherAccount(userId, session);
  if (error) return { error };
  if (!isActiveMember(user)) return { error: "suspended" };
  return { user, ...(await grantAccess(user.id, method)) };
}

/** Envoie par e-mail un lien d'activation encore valable. */
export async function emailAccessLink(token) {
  await requireAdmin();
  const user = await findActivation(token);
  if (!user) return { error: "expired" };

  try {
    await sendMail({
      to: user.email,
      ...buildAccessEmail({
        name: user.name,
        email: user.email,
        url: activationUrl(token),
        days: ACTIVATION_DAYS,
      }),
    });
  } catch (error) {
    console.error("[Email] Lien d'activation non envoyé :", error.message);
    return { error: "mail" };
  }
  return { success: true };
}

export async function updateUserRole(userId, role) {
  const session = await requireAdmin();
  if (!TEAM_ROLES.includes(role)) return { error: "unknown" };
  const { user, error } = await otherAccount(userId, session);
  if (error) return { error };

  await prisma.user.update({ where: { id: user.id }, data: { role } });
  return { success: true };
}

/**
 * Suspend un compte, ou le réactive. Une suspension ferme aussitôt ses
 * sessions et annule son lien d'activation ; ses événements restent.
 */
export async function suspendUser(userId, suspend = true) {
  const session = await requireAdmin();
  const { user, error } = await otherAccount(userId, session);
  if (error) return { error };

  if (suspend) {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { suspended: true } });
      await revokeAccess(user.id, tx);
    });
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        suspended: false,
        // Un compte d'avant l'équipe n'a pas de rôle qui donne accès.
        ...(!TEAM_ROLES.includes(user.role) && { role: "editor" }),
      },
    });
  }
  return { success: true };
}

/**
 * Supprime un compte. Ses événements passent d'abord à l'administrateur qui
 * le supprime : sinon la base les effacerait avec lui, invités compris.
 */
export async function deleteUserAdmin(userId) {
  const session = await requireAdmin();
  const { user, error } = await otherAccount(userId, session);
  if (error) return { error };

  await prisma.$transaction(async (tx) => {
    await tx.event.updateMany({
      where: { userId: user.id },
      data: { userId: session.userId },
    });
    await tx.template.updateMany({
      where: { userId: user.id },
      data: { userId: session.userId },
    });
    await revokeAccess(user.id, tx);
    await tx.user.delete({ where: { id: user.id } });
  });
  return { success: true };
}

// ─── Permissions (Admin seulement) ───────────────────────────────────────────

/** Droits des éditeurs, tels qu'ils s'appliquent en ce moment. */
export async function getEditorPermissions() {
  await requireAdmin();
  return getRolePermissions("editor");
}

/**
 * Donne ou retire un droit à tous les éditeurs, dès leur prochaine action.
 * Les droits de l'administrateur ne se règlent pas, ni ceux qui lui sont
 * réservés (voir isConfigurable).
 *
 * @returns {Promise<{ error: "unknown" } | { success: true }>}
 */
export async function setEditorPermission(permission, allowed) {
  await requireAdmin();
  if (!isConfigurable("editor", permission) || typeof allowed !== "boolean") {
    return { error: "unknown" };
  }
  await prisma.rolePermission.upsert({
    where: { role_permission: { role: "editor", permission } },
    create: { role: "editor", permission, allowed },
    update: { allowed },
  });
  return { success: true };
}

// ─── Événements (Admin seulement) ────────────────────────────────────────────

/**
 * Tous les événements de la plateforme, avec leur créateur : la page
 * Admin › Événements. Les présents sont comptés en base (groupBy) plutôt
 * qu'en chargeant chaque invité.
 */
export async function getAllEventsAdmin() {
  await requireAdmin();
  const [events, confirmed] = await Promise.all([
    prisma.event.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        eventDate: true,
        location: true,
        status: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
        _count: { select: { guests: true } },
      },
    }),
    prisma.guest.groupBy({
      by: ["eventId"],
      where: { rsvpStatus: "confirmed" },
      _count: { _all: true },
    }),
  ]);

  const confirmedByEvent = new Map(
    confirmed.map((row) => [row.eventId, row._count._all]),
  );
  return events.map(({ _count, ...event }) => ({
    ...event,
    guestCount: _count.guests,
    confirmedCount: confirmedByEvent.get(event.id) ?? 0,
  }));
}

// ─── Répertoire des contacts (droit « contact.manage ») ──────────────────────

const CONTACTS_PER_PAGE = 50;

/**
 * Une page du répertoire des contacts invités (voir lib/guests/contacts.js),
 * les plus récents d'abord. Une page hors limites ramène à la dernière.
 */
export async function getContactsAdmin({ query, page } = {}) {
  await requirePermission("contact.manage");
  const where = contactsWhere(query);
  const total = await prisma.contact.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / CONTACTS_PER_PAGE));
  const current = Math.min(Math.max(1, Math.trunc(Number(page)) || 1), pageCount);

  const contacts = await prisma.contact.findMany({
    where,
    select: CONTACT_SELECT,
    // `id` départage les fiches créées au même instant (import CSV) : sans
    // lui, une fiche pourrait apparaître sur deux pages.
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (current - 1) * CONTACTS_PER_PAGE,
    take: CONTACTS_PER_PAGE,
  });
  return {
    contacts: contacts.map(contactView),
    total,
    page: current,
    pageCount,
    query: cleanContactQuery(query),
  };
}

/**
 * Efface une fiche, par exemple à la demande de la personne. L'invité, s'il
 * existe encore, reste dans la liste de son événement.
 */
export async function deleteContactAdmin(contactId) {
  await requirePermission("contact.manage");
  await prisma.contact.deleteMany({ where: { id: String(contactId) } });
  return { success: true };
}

// ─── Chiffres de la plateforme (Admin seulement) ─────────────────────────────

export async function getAdminStats() {
  await requireAdmin();
  const [editors, totalEvents, totalTemplates, admins] = await Promise.all([
    prisma.user.count({ where: { role: "editor", suspended: false } }),
    prisma.event.count(),
    prisma.template.count(),
    prisma.user.count({ where: { role: "admin", suspended: false } }),
  ]);
  return { editors, totalEvents, totalTemplates, admins };
}
