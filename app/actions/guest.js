"use server";

import { nanoid } from "nanoid";

import { canAccessEvent } from "@/app/actions/auth";
import { recordContact } from "@/lib/guests/contacts";
import { prisma } from "@/lib/prisma";
import { Refusal, refusable } from "@/lib/refusal";
import { clampSeats, newTicketCode } from "@/lib/tickets";

/** Lignes d'un fichier CSV ajoutées par appel (voir addGuests). */
const IMPORT_BATCH = 50;

// ─── Droits ─────────────────────────────────────────────────────────────────
async function assertCan(permission, eventId) {
  if (!(await canAccessEvent(eventId, permission))) throw new Error("Accès refusé");
}

export async function getGuests(eventId) {
  try {
    const hasAccess = await canAccessEvent(eventId);
    if (!hasAccess) throw new Error("Unauthorized");

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });
    if (!event) throw new Error("Event not found");

    // Le code du billet ne sert qu'à l'entrée ; le lien personnel, qu'à la
    // personne qui envoie les invitations.
    const canSend = await canAccessEvent(eventId, "guest.send");
    return await prisma.guest.findMany({
      where: { eventId },
      omit: { ticketCode: true, invitationToken: !canSend },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Error fetching guests:", error);
    throw new Error("Failed to fetch guests");
  }
}

// ─── Ajout ──────────────────────────────────────────────────────────────────

/**
 * L'événement, s'il accepte des invités ajoutés à la main. Lien unique ou
 * liste d'invités : un événement utilise l'un ou l'autre (voir
 * app/actions/public-link.js).
 */
async function eventOpenToGuests(eventId) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) throw new Error("Event not found");
  const linkGuests = await prisma.guest.count({ where: { eventId, source: "link" } });
  if (event.publicLinkEnabled || linkGuests > 0) throw new Refusal("guest_link_mode");
  return event;
}

/** Crée l'invité et sa fiche du répertoire des contacts, ensemble. */
async function createGuest(event, data) {
  const name = String(data?.name ?? "").trim().slice(0, 120);
  const email = String(data?.email ?? "").trim().slice(0, 200);
  const phone = String(data?.phone ?? "").trim().slice(0, 30);
  if (!name) throw new Refusal("guest_name");
  if (!email.includes("@")) throw new Refusal("guest_email");

  try {
    return await prisma.$transaction(async (tx) => {
      const created = await tx.guest.create({
        data: {
          eventId: event.id,
          name,
          email,
          phone: phone || null,
          seats: clampSeats(data?.seats),
          invitationToken: nanoid(32),
          ticketCode: newTicketCode(),
        },
      });
      await recordContact(tx, { name, email, phone, source: "host", event });
      return created;
    });
  } catch (error) {
    // Unicité (eventId, email).
    if (error?.code === "P2002") throw new Refusal("guest_email_taken", { email });
    throw error;
  }
}

/** Ajoute un invité à la main. Refus : voir `errors.guest_*`. */
export async function addGuest(eventId, data) {
  return refusable(async () => {
    await assertCan("guest.edit", eventId);
    const event = await eventOpenToGuests(eventId);
    return createGuest(event, data);
  });
}

/**
 * Ajoute les invités d'un fichier. Une ligne refusée (e-mail déjà inscrit,
 * champ manquant) n'arrête pas les autres : elle revient avec sa raison.
 * L'écran envoie le fichier par lots (IMPORT_BATCH) et montre l'avancée.
 *
 * @param {Array<{ name, email, phone, seats }>} rows
 * @returns {Promise<{ added: number, refused: Array<{ name: string, error: string, values: object }> }>}
 */
export async function addGuests(eventId, rows) {
  return refusable(async () => {
    await assertCan("guest.edit", eventId);
    const event = await eventOpenToGuests(eventId);

    let added = 0;
    const refused = [];
    for (const row of (Array.isArray(rows) ? rows : []).slice(0, IMPORT_BATCH)) {
      const result = await refusable(() => createGuest(event, row));
      if (result.error) {
        refused.push({ name: String(row?.name ?? ""), error: result.error, values: result.values });
      } else {
        added += 1;
      }
    }
    return { added, refused };
  });
}

// ─── Modification et suppression ────────────────────────────────────────────

/**
 * Modifie un invité : nom, email, téléphone et places réservées. Si l'invité
 * avait annoncé plus de personnes que ses nouvelles places, sa réponse est
 * ramenée à ce nombre.
 *
 * Un invité inscrit par le lien unique (`source: "link"`) peut rester sans
 * email, à condition de garder un téléphone : c'est ce qu'il a donné.
 *
 * De nouvelles coordonnées s'ajoutent au répertoire des contacts, les
 * anciennes y restent (voir lib/guests/contacts.js).
 */
export async function updateGuest(guestId, data) {
  return refusable(async () => {
    const guest = await prisma.guest.findUnique({
      where: { id: guestId },
      select: {
        id: true,
        eventId: true,
        name: true,
        email: true,
        phone: true,
        attendingCount: true,
        source: true,
        event: { select: { id: true, title: true, eventDate: true } },
      },
    });
    if (!guest) throw new Refusal("guest_gone");

    await assertCan("guest.edit", guest.eventId);

    const name = String(data?.name ?? "").trim().slice(0, 120);
    const email = String(data?.email ?? "").trim().slice(0, 200);
    const phone = String(data?.phone ?? "").trim().slice(0, 30);
    const seats = clampSeats(data?.seats);
    const emailOptional = guest.source === "link";
    if (!name) throw new Refusal("guest_name");
    if (email ? !email.includes("@") : !emailOptional) throw new Refusal("guest_email");
    if (!email && !phone) throw new Refusal("guest_contact");

    // Sans email, pas de recherche de doublon : `email: ""` ne correspond à
    // personne, et un filtre vide (undefined) correspondrait à tout le monde.
    if (email) {
      const duplicate = await prisma.guest.findFirst({
        where: { eventId: guest.eventId, email, NOT: { id: guest.id } },
        select: { id: true },
      });
      if (duplicate) throw new Refusal("guest_email_taken", { email });
    }

    // Changer seulement les places ne touche pas au répertoire : une fiche
    // supprimée par un admin ne revient pas pour autant.
    const contactChanged =
      name !== guest.name || email !== (guest.email ?? "") || phone !== (guest.phone ?? "");

    return prisma.$transaction(async (tx) => {
      const updated = await tx.guest.update({
        where: { id: guest.id },
        data: {
          name,
          email: email || null,
          phone: phone || null,
          seats,
          ...(guest.attendingCount > seats && { attendingCount: seats }),
        },
      });
      if (contactChanged) {
        await recordContact(tx, { name, email, phone, source: guest.source, event: guest.event });
      }
      return updated;
    });
  });
}

export async function deleteGuest(guestId) {
  return refusable(async () => {
    const guest = await prisma.guest.findUnique({
      where: { id: guestId },
      select: { eventId: true },
    });
    if (!guest) throw new Refusal("guest_gone");

    await assertCan("guest.delete", guest.eventId);
    await prisma.guest.delete({ where: { id: guestId } });
    return { success: true };
  });
}
