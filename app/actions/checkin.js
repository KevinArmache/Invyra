"use server";

import { nanoid } from "nanoid";

import { prisma } from "@/lib/prisma";
import { canAccessEvent } from "@/app/actions/auth";
import { expectedPeople, headcount } from "@/lib/guests/people";
import { Refusal, refusable } from "@/lib/refusal";
import { SITE_URL } from "@/lib/site";
import { MAX_SEATS, clampSeats, parseScannedCode } from "@/lib/tickets";

/**
 * Accueil des invités le jour J.
 *
 * L'hôte crée un lien secret (/check-in/<jeton>) qu'il confie à l'équipe
 * d'accueil : elle scanne les billets sans compte Invyra. Régénérer le lien
 * coupe l'accès de l'ancien.
 *
 * Côté équipe, chaque action reçoit ce jeton et retrouve l'événement à chaque
 * appel : un lien régénéré cesse de fonctionner aussitôt, même sur une page
 * déjà ouverte. Un refus attendu (lien remplacé, invité retiré de la liste)
 * revient en `{ error }`, avec sa raison (lib/refusal.js).
 */

// ─── Côté hôte ──────────────────────────────────────────────────────────────

function checkInUrl(token) {
  return token ? `${SITE_URL}/check-in/${token}` : null;
}

/**
 * Lien d'accueil de l'événement, s'il existe. Il suffit à enregistrer des
 * arrivées : sans le droit « checkin.manage », il n'est pas donné.
 *
 * @returns {Promise<{ url: string | null }>}
 */
export async function getCheckInLink(eventId) {
  if (!(await canAccessEvent(eventId))) throw new Error("Accès refusé");
  if (!(await canAccessEvent(eventId, "checkin.manage"))) return { url: null };
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { checkInToken: true },
  });
  return { url: checkInUrl(event?.checkInToken) };
}

/** Crée le lien d'accueil, ou le remplace : l'ancien ne fonctionne plus. */
export async function regenerateCheckInLink(eventId) {
  if (!(await canAccessEvent(eventId, "checkin.manage"))) throw new Error("Accès refusé");
  const event = await prisma.event.update({
    where: { id: eventId },
    data: { checkInToken: nanoid(24) },
    select: { checkInToken: true },
  });
  return { url: checkInUrl(event.checkInToken) };
}

// ─── Côté équipe d'accueil ──────────────────────────────────────────────────

const GUEST_SELECT = {
  id: true,
  eventId: true,
  name: true,
  seats: true,
  attendingCount: true,
  rsvpStatus: true,
  checkedInAt: true,
  checkedInCount: true,
};

/** Ce que l'écran d'accueil montre d'un invité. */
function guestView(guest) {
  return {
    id: guest.id,
    name: guest.name,
    seats: guest.seats,
    people: expectedPeople(guest),
    rsvpStatus: guest.rsvpStatus,
    checkedInAt: guest.checkedInAt,
    checkedInCount: guest.checkedInCount,
  };
}

/** Événement du lien d'accueil, ou null pour un jeton inconnu ou remplacé. */
async function findEvent(token) {
  if (typeof token !== "string" || token.length < 16 || token.length > 64) {
    return null;
  }
  return prisma.event.findUnique({
    where: { checkInToken: token },
    select: { id: true, title: true, eventDate: true, time: true, location: true },
  });
}

async function eventFor(token) {
  const event = await findEvent(token);
  if (!event) throw new Refusal("checkin_link");
  return event;
}

/** Invité de l'événement, ou refus s'il n'en fait pas partie. */
async function guestOf(event, guestId) {
  const guest = await prisma.guest.findUnique({
    where: { id: String(guestId ?? "") },
    select: GUEST_SELECT,
  });
  if (!guest || guest.eventId !== event.id) throw new Refusal("guest_gone");
  return guest;
}

/**
 * Enregistre l'arrivée d'un invité s'il n'est pas déjà entré. La condition
 * `checkedInAt: null` est vérifiée par la base : deux agents qui scannent le
 * même billet au même moment ne l'enregistrent qu'une fois.
 *
 * @returns {Promise<boolean>} vrai si l'arrivée vient d'être enregistrée
 */
async function markArrived(guest) {
  const { count } = await prisma.guest.updateMany({
    where: { id: guest.id, checkedInAt: null },
    data: { checkedInAt: new Date(), checkedInCount: expectedPeople(guest) },
  });
  return count === 1;
}

/**
 * Compteurs de l'accueil et dernières arrivées.
 *
 * - personnes : arrivées / attendues (confirmés, nombre annoncé sinon places) ;
 * - invités : arrivés / confirmés.
 */
async function summaryOf(eventId) {
  const guests = await prisma.guest.findMany({
    where: { eventId },
    select: GUEST_SELECT,
  });

  const inside = guests.filter((guest) => guest.checkedInAt);
  const { expected, entered } = headcount(guests);

  return {
    summary: {
      arrivedPeople: entered,
      expectedPeople: expected,
      arrivedGuests: inside.length,
      confirmedGuests: guests.filter((guest) => guest.rsvpStatus === "confirmed").length,
    },
    recent: inside
      .sort((a, b) => b.checkedInAt - a.checkedInAt)
      .slice(0, 8)
      .map(guestView),
  };
}

/**
 * État de l'accueil : l'événement, ses compteurs, les dernières arrivées.
 * null pour un lien inconnu ou remplacé ; une erreur de base remonte telle
 * quelle, pour que la page la distingue d'un lien invalide.
 */
export async function getCheckInState(token) {
  const event = await findEvent(token);
  if (!event) return null;
  const { summary, recent } = await summaryOf(event.id);
  return {
    event: {
      title: event.title,
      eventDate: event.eventDate,
      time: event.time,
      location: event.location,
    },
    summary,
    recent,
  };
}

/**
 * Billet scanné (ou code tapé à la main).
 *
 * @returns {Promise<{ status: "ok"|"already"|"not_confirmed"|"unknown", guest?: object }>}
 *   « ok » : l'arrivée vient d'être enregistrée ;
 *   « already » : l'invité est déjà entré (heure dans `guest.checkedInAt`) ;
 *   « not_confirmed » : billet valide, mais l'invité n'a pas confirmé, l'agent
 *   décide (voir checkInGuest) ;
 *   « unknown » : aucun invité de cet événement n'a ce code.
 */
export async function scanTicket(token, rawCode) {
  return refusable(async () => {
    const event = await eventFor(token);
    const code = parseScannedCode(rawCode);
    if (!code) return { status: "unknown" };

    const guest = await prisma.guest.findUnique({
      where: { ticketCode: code },
      select: GUEST_SELECT,
    });
    if (!guest || guest.eventId !== event.id) return { status: "unknown" };

    if (guest.checkedInAt) return { status: "already", guest: guestView(guest) };
    if (guest.rsvpStatus !== "confirmed") {
      return { status: "not_confirmed", guest: guestView(guest) };
    }

    return checkInResult(guest);
  });
}

/**
 * Fait entrer un invité choisi dans la recherche, ou laissé entrer par
 * l'agent alors qu'il n'avait pas confirmé.
 */
export async function checkInGuest(token, guestId) {
  return refusable(async () => {
    const guest = await guestOf(await eventFor(token), guestId);
    if (guest.checkedInAt) return { status: "already", guest: guestView(guest) };
    return checkInResult(guest);
  });
}

async function checkInResult(guest) {
  const arrived = await markArrived(guest);
  const fresh = await prisma.guest.findUnique({
    where: { id: guest.id },
    select: GUEST_SELECT,
  });
  return { status: arrived ? "ok" : "already", guest: guestView(fresh) };
}

/** Corrige le nombre de personnes entrées avec un invité. */
export async function setCheckInCount(token, guestId, count) {
  return refusable(async () => {
    const guest = await guestOf(await eventFor(token), guestId);
    // Son entrée a pu être annulée entre-temps, sur un autre téléphone.
    if (!guest.checkedInAt) throw new Refusal("checkin_undone");

    const updated = await prisma.guest.update({
      where: { id: guest.id },
      data: { checkedInCount: clampSeats(count, MAX_SEATS) },
      select: GUEST_SELECT,
    });
    return { guest: guestView(updated) };
  });
}

/** Annule une entrée enregistrée par erreur. */
export async function undoCheckIn(token, guestId) {
  return refusable(async () => {
    const guest = await guestOf(await eventFor(token), guestId);
    const updated = await prisma.guest.update({
      where: { id: guest.id },
      data: { checkedInAt: null, checkedInCount: null },
      select: GUEST_SELECT,
    });
    return { guest: guestView(updated) };
  });
}

/**
 * Recherche par nom (ou par code de billet) pour un invité sans téléphone
 * ou dont le billet ne se scanne pas.
 */
export async function searchCheckInGuests(token, query) {
  return refusable(async () => {
    const event = await eventFor(token);
    const needle = String(query ?? "").trim().slice(0, 80);
    if (needle.length < 2) return { guests: [] };

    const code = parseScannedCode(needle);
    const guests = await prisma.guest.findMany({
      where: {
        eventId: event.id,
        OR: [
          { name: { contains: needle, mode: "insensitive" } },
          ...(code ? [{ ticketCode: code }] : []),
        ],
      },
      select: GUEST_SELECT,
      orderBy: { name: "asc" },
      take: 20,
    });
    return { guests: guests.map(guestView) };
  });
}
