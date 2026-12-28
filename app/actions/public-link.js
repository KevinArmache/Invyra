"use server";

import { after } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { nanoid } from "nanoid";

import { prisma } from "@/lib/prisma";
import { getSession, isEventOwnerOrAdmin } from "@/app/actions/auth";
import { getMyCollaboratorRole } from "@/app/actions/collaborator";
import { deliverInvitationEmail } from "@/lib/email/guest-invitation";
import { hasGuestCapacity, isLinkFull } from "@/lib/guests/capacity";
import { recordContact } from "@/lib/guests/contacts";
import { guestListUrl, newGuestListToken } from "@/lib/guests/guest-list";
import {
  findPublicEvent,
  joinCookieName,
  newPublicToken,
  publicLinkUrl,
} from "@/lib/guests/public-link";
import { normalizePhone, phoneKey } from "@/lib/phone";
import {
  PUBLIC_MAX_GUESTS,
  PUBLIC_MAX_SEATS,
  clampSeats,
  newTicketCode,
  parseGuestLimit,
} from "@/lib/tickets";

/**
 * Lien unique de l'invitation.
 *
 * L'hôte partage un seul lien (/join/<jeton>). Chaque personne qui l'ouvre
 * saisit son nom et son téléphone : une ligne Guest est créée pour elle,
 * avec son propre jeton, puis elle est envoyée vers son invitation
 * personnelle (/invite/<jeton>). Réponse, billet, souvenirs et accueil
 * fonctionnent ensuite exactement comme pour un invité ajouté par l'hôte.
 *
 * Régénérer le lien coupe l'ancien ; le désactiver le met en pause sans le
 * perdre. Les invités déjà inscrits gardent leur invitation dans les deux cas.
 *
 * Le lien accepte un nombre limité d'inscriptions (Event.publicMaxGuests),
 * fixé par l'hôte avant de l'activer ; une fois atteint, la page /join
 * affiche « complet ».
 *
 * Lien unique ou liste d'invités : un événement utilise l'un ou l'autre.
 * Le lien ne s'ouvre pas tant que l'hôte a ajouté des invités à la main, et
 * addGuest (app/actions/guest.js) refuse un invité tant que le lien est actif
 * ou que des personnes s'y sont inscrites.
 *
 * La même section partage la liste des invités par un second lien, en
 * lecture seule et sans compte (/guest-list/<jeton>, voir
 * lib/guests/guest-list.js).
 */

// ─── Côté hôte ──────────────────────────────────────────────────────────────

async function canManage(eventId) {
  const session = await getSession();
  if (!session) return false;
  if (await isEventOwnerOrAdmin(eventId)) return true;
  return (await getMyCollaboratorRole(eventId)) === "editor";
}

async function assertCanManage(eventId) {
  if (!(await canManage(eventId))) {
    throw new Error("Seul le propriétaire ou un éditeur peut gérer le lien unique.");
  }
}

/** Ce que le tableau de bord montre du lien. */
function linkView(event) {
  return {
    canManage: true,
    enabled: Boolean(event.publicLinkEnabled && event.publicToken),
    url: publicLinkUrl(event.publicToken),
    maxSeats: event.publicMaxSeats,
    maxGuests: event.publicMaxGuests ?? null,
    listUrl: guestListUrl(event.guestListToken),
  };
}

const LINK_SELECT = {
  title: true,
  publicToken: true,
  publicLinkEnabled: true,
  publicMaxSeats: true,
  publicMaxGuests: true,
  guestListToken: true,
};

/** Lien que le tableau de bord ne montre pas (lecture seule, événement absent). */
const NO_LINK = {
  canManage: false,
  enabled: false,
  url: null,
  maxSeats: 1,
  maxGuests: null,
  listUrl: null,
};

const LIST_MODE_MESSAGE =
  "Cet événement a déjà une liste d'invités. Le lien unique et la liste d'invités ne se combinent pas : retirez d'abord les invités ajoutés à la main.";

const LIMIT_REQUIRED_MESSAGE =
  "Indiquez le nombre maximal d'inscriptions avant d'activer le lien unique.";

const LIMIT_RANGE_MESSAGE = `Indiquez un nombre d'inscriptions entre 1 et ${PUBLIC_MAX_GUESTS.toLocaleString("fr-FR")}.`;

/** La limite ne descend pas sous le nombre de personnes déjà inscrites. */
async function assertLimitAboveJoined(eventId, limit) {
  const joined = await prisma.guest.count({ where: { eventId, source: "link" } });
  if (limit < joined) {
    const who = joined === 1 ? "1 personne est déjà inscrite" : `${joined} personnes sont déjà inscrites`;
    throw new Error(`${who} : la limite ne peut pas être inférieure à ${joined}.`);
  }
}

/**
 * Avant d'ouvrir le lien (activation, réactivation, nouveau lien) : aucun
 * invité ajouté à la main, et une limite d'inscriptions, celle envoyée ou
 * celle déjà enregistrée.
 *
 * @param {{ publicMaxGuests: number | null }} current
 * @param {unknown} [maxGuests]  limite saisie, absente pour garder l'actuelle
 * @returns {Promise<number>} la limite à enregistrer
 */
async function assertCanOpen(eventId, current, maxGuests) {
  const listed = await prisma.guest.count({
    where: { eventId, source: { not: "link" } },
  });
  if (listed > 0) throw new Error(LIST_MODE_MESSAGE);

  const keep = maxGuests === undefined || maxGuests === null || maxGuests === "";
  const limit = keep ? current.publicMaxGuests : parseGuestLimit(maxGuests);
  if (!keep && !limit) throw new Error(LIMIT_RANGE_MESSAGE);
  if (!limit) throw new Error(LIMIT_REQUIRED_MESSAGE);
  await assertLimitAboveJoined(eventId, limit);
  return limit;
}

/**
 * Lien unique de l'événement. Un collaborateur en lecture seule ne le voit
 * pas (`canManage: false`).
 *
 * @returns {Promise<{ canManage: boolean, enabled: boolean, url: string | null, maxSeats: number, maxGuests: number | null, listUrl: string | null }>}
 */
export async function getPublicLink(eventId) {
  if (!(await canManage(eventId))) return NO_LINK;
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: LINK_SELECT,
  });
  if (!event) return NO_LINK;
  return linkView(event);
}

/**
 * Active ou met en pause le lien. Le jeton est créé à la première
 * activation et conservé ensuite : réactiver redonne le même lien.
 *
 * @param {unknown} [maxGuests]  limite d'inscriptions saisie avec
 *   l'activation ; obligatoire tant qu'aucune n'est enregistrée
 */
export async function setPublicLinkEnabled(eventId, enabled, maxGuests) {
  await assertCanManage(eventId);
  const current = await prisma.event.findUnique({
    where: { id: eventId },
    select: LINK_SELECT,
  });
  if (!current) throw new Error("Événement introuvable");

  const limit = enabled ? await assertCanOpen(eventId, current, maxGuests) : null;

  const event = await prisma.event.update({
    where: { id: eventId },
    data: {
      publicLinkEnabled: Boolean(enabled),
      ...(enabled && { publicMaxGuests: limit }),
      ...(enabled && !current.publicToken && { publicToken: newPublicToken(current.title) }),
    },
    select: LINK_SELECT,
  });
  return linkView(event);
}

/** Remplace le lien : l'ancien cesse de fonctionner aussitôt. */
export async function regeneratePublicLink(eventId) {
  await assertCanManage(eventId);
  const current = await prisma.event.findUnique({
    where: { id: eventId },
    select: LINK_SELECT,
  });
  if (!current) throw new Error("Événement introuvable");
  await assertCanOpen(eventId, current);

  const event = await prisma.event.update({
    where: { id: eventId },
    data: { publicToken: newPublicToken(current.title), publicLinkEnabled: true },
    select: LINK_SELECT,
  });
  return linkView(event);
}

/**
 * Réglages du lien : personnes qu'un inscrit peut annoncer, lui compris
 * (`maxSeats`), et inscriptions acceptées au plus (`maxGuests`). Un
 * réglage absent reste tel quel.
 */
export async function updatePublicLinkSettings(eventId, { maxSeats, maxGuests } = {}) {
  await assertCanManage(eventId);

  const data = {};
  if (maxSeats !== undefined) data.publicMaxSeats = clampSeats(maxSeats, PUBLIC_MAX_SEATS);
  if (maxGuests !== undefined) {
    const limit = parseGuestLimit(maxGuests);
    if (!limit) throw new Error(LIMIT_RANGE_MESSAGE);
    await assertLimitAboveJoined(eventId, limit);
    data.publicMaxGuests = limit;
  }

  const event = await prisma.event.update({
    where: { id: eventId },
    data,
    select: LINK_SELECT,
  });
  return linkView(event);
}

/**
 * Crée le lien de la liste des invités, ou le remplace : l'ancien cesse
 * aussitôt de fonctionner.
 */
export async function regenerateGuestListLink(eventId) {
  await assertCanManage(eventId);
  const event = await prisma.event.update({
    where: { id: eventId },
    data: { guestListToken: newGuestListToken() },
    select: LINK_SELECT,
  });
  return linkView(event);
}

/** Supprime le lien de la liste : plus personne ne peut l'ouvrir. */
export async function disableGuestListLink(eventId) {
  await assertCanManage(eventId);
  const event = await prisma.event.update({
    where: { id: eventId },
    data: { guestListToken: null },
    select: LINK_SELECT,
  });
  return linkView(event);
}

// ─── Côté invité ────────────────────────────────────────────────────────────

const NAME_MAX = 120;
const EMAIL_MAX = 200;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Texte saisi : espaces superflus retirés, longueur bornée. */
function cleanText(value, max) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

/** Un an : le temps qu'un invité retrouve son invitation depuis le lien unique. */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * Inscription par le lien unique, appelée par le formulaire de la page
 * /join (useActionState), qui transmet le jeton du lien dans le champ
 * `slug`. Renvoie `{ error }` à afficher, ou redirige vers l'invitation
 * personnelle de l'invité.
 *
 * Un numéro déjà inscrit à cet événement ne reçoit pas le lien de l'autre
 * invité : qui connaît le numéro d'un proche ne doit pas pouvoir ouvrir son
 * invitation ni changer sa réponse.
 *
 * @returns {Promise<{ error: string, field?: string }>}
 */
export async function joinEvent(_previousState, formData) {
  // Champ invisible : seul un robot le remplit.
  if (cleanText(formData.get("website"), 100)) {
    return { error: "unknown" };
  }

  const found = await findPublicEvent(String(formData.get("slug") ?? ""));
  if (!found) return { error: "closed" };
  if (!found.event.invitationTemplate) return { error: "closed" };

  const name = cleanText(formData.get("name"), NAME_MAX);
  const phone = normalizePhone(formData.get("phone"));
  const email = cleanText(formData.get("email"), EMAIL_MAX).toLowerCase();
  const seats = clampSeats(formData.get("seats"), found.maxSeats);

  if (name.length < 2) return { error: "name", field: "name" };
  if (!phone) return { error: "phone", field: "phone" };
  if (email && !EMAIL_PATTERN.test(email)) return { error: "email", field: "email" };

  if (!(await hasGuestCapacity(found.id, found.owner))) {
    return { error: "full" };
  }

  // Un même numéro peut avoir été écrit autrement par l'hôte (« 0812… »,
  // « +243 812… ») : on compare les derniers chiffres (voir phoneKey).
  const key = phoneKey(phone);
  const withPhone = await prisma.guest.findMany({
    where: { eventId: found.id, phone: { not: null } },
    select: { phone: true },
  });
  if (withPhone.some((guest) => phoneKey(guest.phone) === key)) {
    return { error: "duplicate", field: "phone" };
  }

  let guest;
  try {
    guest = await prisma.$transaction(async (tx) => {
      // Verrou sur la ligne de l'événement : deux inscriptions simultanées
      // passent l'une après l'autre, la limite ne peut pas être dépassée.
      await tx.$queryRaw`SELECT 1 FROM "events" WHERE "id" = ${found.id} FOR UPDATE`;
      if (await isLinkFull(found.id, found.maxGuests, tx)) return null;

      const created = await tx.guest.create({
        data: {
          eventId: found.id,
          name,
          email: email || null,
          phone,
          seats,
          source: "link",
          invitationToken: nanoid(32),
          ticketCode: newTicketCode(),
        },
        select: { id: true, invitationToken: true },
      });
      await recordContact(tx, { name, email, phone, source: "link", event: found.event });
      return created;
    });
  } catch (error) {
    // Unicité (eventId, email) : cet e-mail est déjà inscrit.
    if (error?.code === "P2002") return { error: "duplicate", field: "email" };
    console.error("[join] Inscription impossible :", error);
    return { error: "unknown" };
  }
  // Limite d'inscriptions atteinte.
  if (!guest) return { error: "full" };

  (await cookies()).set(joinCookieName(found.id), guest.invitationToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });

  // L'e-mail part une fois l'invité redirigé : l'envoi SMTP ne le fait pas
  // attendre, et un échec ne l'empêche pas d'ouvrir son invitation.
  if (email) {
    after(() =>
      deliverInvitationEmail(guest.id).catch((error) =>
        console.error("[join] E-mail d'invitation non envoyé :", error.message),
      ),
    );
  }

  redirect(`/invite/${guest.invitationToken}?welcome=1`);
}
