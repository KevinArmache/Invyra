"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/prisma/generated/prisma/client";
import { getSession, canAccessEvent } from "@/app/actions/auth";
import { validateTemplateConfig } from "@/lib/templates/validation";
import { deriveLocation, parseItineraryField } from "@/lib/itinerary";

/** Événements par page dans la liste (/dashboard/events). */
const EVENTS_PAGE_SIZE = 9;

/** Compte qui a créé l'événement, montré à toute l'équipe. */
const CREATOR_SELECT = { select: { id: true, name: true, email: true } };

const NO_GUESTS = {
  guest_count: 0,
  confirmed_count: 0,
  declined_count: 0,
  maybe_count: 0,
  viewed_count: 0,
  sent_count: 0,
};

/**
 * Invités, réponses, ouvertures et envois de plusieurs événements, comptés en
 * base plutôt qu'en chargeant chaque invité. « Peut-être » est une réponse à
 * part entière : le tableau de bord et la fiche de l'événement doivent
 * compter la même chose.
 *
 * @param {string[]} [eventIds]  tous les événements si absent
 * @returns {Promise<(eventId: string) => typeof NO_GUESTS>}
 */
async function guestCounter(eventIds) {
  const where = eventIds ? { eventId: { in: eventIds } } : {};
  const total = { _count: { _all: true } };
  const [answers, viewed, sent] = await Promise.all([
    prisma.guest.groupBy({ by: ["eventId", "rsvpStatus"], where, ...total }),
    prisma.guest.groupBy({
      by: ["eventId"],
      where: { ...where, invitationViewedAt: { not: null } },
      ...total,
    }),
    prisma.guest.groupBy({
      by: ["eventId"],
      where: { ...where, invitationSentAt: { not: null } },
      ...total,
    }),
  ]);

  const byEvent = new Map();
  const countsOf = (eventId) => {
    if (!byEvent.has(eventId)) byEvent.set(eventId, { ...NO_GUESTS });
    return byEvent.get(eventId);
  };
  for (const row of answers) {
    const counts = countsOf(row.eventId);
    counts.guest_count += row._count._all;
    if (["confirmed", "declined", "maybe"].includes(row.rsvpStatus)) {
      counts[`${row.rsvpStatus}_count`] = row._count._all;
    }
  }
  for (const row of viewed) countsOf(row.eventId).viewed_count = row._count._all;
  for (const row of sent) countsOf(row.eventId).sent_count = row._count._all;

  return (eventId) => byEvent.get(eventId) ?? NO_GUESTS;
}

/**
 * Numéro de contact affiché sur les invitations : texte libre (le format est
 * guidé par le champ du formulaire), borné à 30 caractères, null si vide.
 */
function cleanContactPhone(value) {
  return String(value ?? "").trim().slice(0, 30) || null;
}

/**
 * Itinéraire envoyé par le formulaire (voir lib/itinerary.js) et lieu qui
 * le résume. `undefined` si le champ est absent ou illisible : rien n'est
 * alors modifié.
 */
function itineraryData(raw) {
  const stops = parseItineraryField(raw);
  if (stops === undefined) {
    if (raw !== undefined) console.warn("[event] Itinéraire illisible, ignoré.");
    return undefined;
  }
  return {
    // Une colonne JSON se vide avec DbNull : `null` y est refusé.
    itinerary: stops.length > 0 ? stops : Prisma.DbNull,
    location: deriveLocation(stops),
  };
}

/**
 * Tous les événements de la plateforme avec leurs compteurs, pour le tableau
 * de bord et les statistiques. Sans les modèles : un seul peut peser
 * plusieurs centaines de Ko, `hasTemplate` dit seulement s'il y en a un.
 */
export async function getEvents() {
  try {
    const user = await getSession();
    if (!user) throw new Error("Unauthorized");

    const [events, countsOf] = await Promise.all([
      prisma.event.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          title: true,
          eventDate: true,
          time: true,
          location: true,
          status: true,
          templateCopy: { select: { id: true } },
        },
      }),
      guestCounter(),
    ]);

    return events.map(({ templateCopy, ...event }) => ({
      ...event,
      hasTemplate: Boolean(templateCopy),
      ...countsOf(event.id),
    }));
  } catch (error) {
    console.error("Error fetching events:", error);
    throw new Error("Failed to fetch events");
  }
}

/**
 * Une page de la liste des événements, les plus récents d'abord, avec leur
 * modèle pour la vignette. La recherche porte sur le titre, le lieu et la
 * personne qui a créé l'événement. Une page hors limites ramène à la dernière.
 *
 * @returns {Promise<{ events, total, totalAll, page, pageCount, query }>}
 *   `totalAll` : événements sans filtre, pour distinguer « aucun événement »
 *   de « aucun résultat »
 */
export async function getEventsPage({ query, page } = {}) {
  const user = await getSession();
  if (!user) throw new Error("Unauthorized");

  const search =
    typeof query === "string" ? query.replace(/\s+/g, " ").trim().slice(0, 100) : "";
  const contains = { contains: search, mode: "insensitive" };
  const where = search
    ? {
        OR: [
          { title: contains },
          { location: contains },
          { user: { name: contains } },
          { user: { email: contains } },
        ],
      }
    : {};

  const [total, totalAll] = await Promise.all([
    prisma.event.count({ where }),
    prisma.event.count(),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / EVENTS_PAGE_SIZE));
  const current = Math.min(Math.max(1, Math.trunc(Number(page)) || 1), pageCount);

  const rows = await prisma.event.findMany({
    where,
    // `id` départage deux événements créés au même instant : sans lui, l'un
    // d'eux pourrait apparaître sur deux pages.
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (current - 1) * EVENTS_PAGE_SIZE,
    take: EVENTS_PAGE_SIZE,
    select: {
      id: true,
      title: true,
      eventDate: true,
      time: true,
      location: true,
      dressCode: true,
      contactPhone: true,
      customMessage: true,
      status: true,
      invitationTemplate: true,
      templateCopy: { select: { config: true } },
      user: CREATOR_SELECT,
    },
  });
  const countsOf = await guestCounter(rows.map((event) => event.id));

  return {
    events: rows.map(({ templateCopy, user: creator, ...event }) => ({
      ...event,
      invitationTemplate: templateCopy?.config || event.invitationTemplate,
      creator,
      ...countsOf(event.id),
    })),
    total,
    totalAll,
    page: current,
    pageCount,
    query: search,
  };
}

export async function getEventById(id) {
  try {
    const user = await getSession();
    if (!user) throw new Error("Unauthorized");

    const hasAccess = await canAccessEvent(id);
    if (!hasAccess) throw new Error("Accès refusé");

    const [found, countsOf] = await Promise.all([
      prisma.event.findUnique({
        where: { id },
        include: {
          templateCopy: {
            select: { id: true, config: true, sourceTemplateId: true },
          },
          user: CREATOR_SELECT,
        },
      }),
      guestCounter([id]),
    ]);

    if (!found) throw new Error("Event not found");
    const { user: creator, templateCopy, ...event } = found;

    return {
      ...event,
      creator,
      invitationTemplate: templateCopy?.config || event.invitationTemplate,
      templateSourceId: templateCopy?.sourceTemplateId ?? null,
      // Ces liens ne se lisent que par getCheckInLink et getPublicLink, selon
      // les droits de la personne.
      checkInToken: undefined,
      publicToken: undefined,
      guestListToken: undefined,
      ...countsOf(id),
    };
  } catch (error) {
    console.error("Error fetching event:", error);
    throw new Error("Failed to fetch event");
  }
}

export async function createEvent(data) {
  try {
    const user = await getSession();
    if (!user) throw new Error("Unauthorized");
    if (!user.permissions["event.create"]) throw new Error("Accès refusé");

    const {
      title,
      description,
      event_date,
      location,
      time,
      dress_code,
      contact_phone,
      custom_message,
    } = data;
    if (!title) throw new Error("Title is required");
    const itinerary = itineraryData(data.itinerary);

    // `datetime-local` renvoie une heure locale ; `new Date()` la lit comme
    // telle et Prisma la stocke correctement. Le +1 h appliqué ici décalait
    // chaque événement d'une heure à la création — les dates enregistrées
    // avant ce correctif sont donc en avance d'une heure en base.
    const eventDate = event_date ? new Date(event_date) : null;
    const event = await prisma.event.create({
      data: {
        userId: user.userId,
        title,
        description: description || null,
        eventDate,
        location: location || null,
        ...itinerary,
        time: time || null,
        dressCode: dress_code || null,
        contactPhone: cleanContactPhone(contact_phone),
        customMessage: custom_message || null,
        status: "draft",
      },
    });

    return event;
  } catch (error) {
    console.error("Error creating event:", error);
    throw Error("Failed to create event");
  }
}

export async function updateEvent(id, data) {
  try {
    const user = await getSession();
    if (!user) throw new Error("Unauthorized");

    if (!(await canAccessEvent(id, "event.edit"))) throw new Error("Accès refusé");
    if (
      data.invitation_template !== undefined &&
      !(await canAccessEvent(id, "event.design"))
    ) {
      throw new Error("Accès refusé");
    }

    const existing = await prisma.event.findUnique({
      where: { id },
      include: { templateCopy: { select: { id: true } } },
    });
    if (!existing) throw new Error("Event not found");

    // Voir createEvent : aucun décalage ne doit être appliqué ici non plus.
    const eventDate = data.event_date ? new Date(data.event_date) : undefined;
    const itinerary = itineraryData(data.itinerary);

    if (data.invitation_template !== undefined) {
      const config = validateTemplateConfig(data.invitation_template, {
        allowCode: user.permissions["template.manage"],
      });
      if (existing.templateCopy?.id) {
        await prisma.template.update({
          where: { id: existing.templateCopy.id },
          data: { config },
        });
      } else {
        await prisma.template.create({
          data: {
            userId: existing.userId,
            eventId: existing.id,
            name: `Copie de ${existing.title}`,
            config,
          },
        });
      }
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        title: data.title !== undefined ? data.title : undefined,
        description:
          data.description !== undefined ? data.description : undefined,
        eventDate,
        location: data.location !== undefined ? data.location : undefined,
        // L'itinéraire, quand il est envoyé, fixe aussi le lieu.
        ...itinerary,
        time: data.time !== undefined ? data.time : undefined,
        dressCode: data.dress_code !== undefined ? data.dress_code : undefined,
        contactPhone:
          data.contact_phone !== undefined
            ? cleanContactPhone(data.contact_phone)
            : undefined,
        customMessage:
          data.custom_message !== undefined ? data.custom_message : undefined,
        animationConfig:
          data.animation_config !== undefined
            ? data.animation_config
            : undefined,
        invitationTemplate: undefined,
        emailTemplate:
          data.email_template !== undefined ? data.email_template : undefined,
        status: data.status !== undefined ? data.status : undefined,
      },
    });

    return {
      ...updated,
      invitationTemplate:
        data.invitation_template !== undefined
          ? data.invitation_template
          : updated.invitationTemplate,
    };
  } catch (error) {
    console.error("Error updating event:", error);
    throw new Error("Failed to update event");
  }
}

export async function deleteEvent(id) {
  try {
    const user = await getSession();
    if (!user) throw new Error("Unauthorized");

    if (!(await canAccessEvent(id, "event.delete"))) throw new Error("Accès refusé");

    const existing = await prisma.event.findUnique({
      where: { id },
    });
    if (!existing) throw new Error("Event not found");

    await prisma.$transaction(async (tx) => {
      await tx.template.deleteMany({
        where: { eventId: id },
      });

      await tx.event.delete({
        where: { id },
      });
    });

    return { success: true };
  } catch (error) {
    console.error("Error deleting event:", error);
    throw new Error("Failed to delete event");
  }
}

/**
 * Dernières ouvertures et réponses des invités, sur tous les événements.
 *
 * Un invité peut produire deux entrées : son ouverture, puis sa réponse.
 *
 * @param {number} [limit=8]
 * @returns {Promise<Array<{ id, type, guestName, eventId, eventTitle, at }>>}
 *   `type` : "viewed" | "confirmed" | "declined" | "maybe"
 */
export async function getRecentActivity(limit = 8) {
  const user = await getSession();
  if (!user) throw new Error("Unauthorized");

  const take = Math.min(Math.max(1, Number(limit) || 8), 30);
  const guests = await prisma.guest.findMany({
    where: {
      OR: [
        { invitationViewedAt: { not: null } },
        { rsvpRespondedAt: { not: null } },
      ],
    },
    orderBy: { updatedAt: "desc" },
    take: take * 3,
    select: {
      id: true,
      name: true,
      rsvpStatus: true,
      invitationViewedAt: true,
      rsvpRespondedAt: true,
      event: { select: { id: true, title: true } },
    },
  });

  const items = [];
  for (const guest of guests) {
    const base = {
      guestName: guest.name,
      eventId: guest.event.id,
      eventTitle: guest.event.title,
    };
    if (guest.rsvpRespondedAt && guest.rsvpStatus) {
      items.push({
        ...base,
        id: `${guest.id}:rsvp`,
        type: guest.rsvpStatus,
        at: guest.rsvpRespondedAt,
      });
    }
    if (guest.invitationViewedAt) {
      items.push({
        ...base,
        id: `${guest.id}:viewed`,
        type: "viewed",
        at: guest.invitationViewedAt,
      });
    }
  }

  return items
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, take);
}
