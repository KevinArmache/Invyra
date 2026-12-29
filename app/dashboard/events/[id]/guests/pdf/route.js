import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";

import { canAccessEvent } from "@/app/actions/auth";
import { ANSWERS, answerLabel, answerOf, countAnswers } from "@/lib/guests/answers";
import { enteredPeople, headcount, peopleOf } from "@/lib/guests/people";
import { getTranslations } from "@/lib/i18n/server";
import { dotted } from "@/lib/i18n/typography";
import { clockLabel, eventMoment, recordedDay } from "@/lib/invitation/dates";
import { slugify } from "@/lib/pdf/filename";
import { pdfFonts } from "@/lib/pdf/fonts";
import GuestListDocument from "@/lib/pdf/GuestListDocument";
import { prisma } from "@/lib/prisma";
import { BUSINESS_TIME_ZONE } from "@/lib/site";

/**
 * Liste des invités d'un événement en PDF, téléchargée depuis l'onglet
 * « Invités » de sa fiche. `?status=confirmed` ne garde que les confirmés ;
 * le récapitulatif compte toujours tous les invités.
 *
 * Demande le droit « guest.export ». proxy.js ne vérifie que la présence du
 * cookie de session : l'accès se contrôle ici.
 */
export async function GET(request, { params }) {
  const { id } = await params;
  const onlyConfirmed =
    new URL(request.url).searchParams.get("status") === "confirmed";

  if (!(await canAccessEvent(id, "guest.export"))) {
    return new Response("Forbidden", { status: 403 });
  }

  const [event, guests, { t, locale }, fonts] = await Promise.all([
    prisma.event.findUnique({
      where: { id },
      select: {
        title: true,
        eventDate: true,
        time: true,
        location: true,
        contactPhone: true,
      },
    }),
    prisma.guest.findMany({
      where: { eventId: id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        seats: true,
        attendingCount: true,
        checkedInAt: true,
        checkedInCount: true,
        rsvpStatus: true,
        dietaryRestrictions: true,
        notes: true,
      },
    }),
    getTranslations(),
    pdfFonts(),
  ]);
  if (!event) return new Response("Not found", { status: 404 });

  const rows = guests
    .map((guest) => ({
      id: guest.id,
      name: guest.name,
      email: guest.email,
      phone: guest.phone,
      seats: guest.seats,
      people: peopleOf(guest),
      arrived: guest.checkedInAt
        ? dotted([clockLabel(guest.checkedInAt, locale, BUSINESS_TIME_ZONE), String(enteredPeople(guest))])
        : "",
      answer: answerOf(guest),
      notes: dotted([guest.dietaryRestrictions?.trim(), guest.notes?.trim()]),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, locale, { sensitivity: "base" }));

  const { expected, entered } = headcount(guests);
  const exported = (key) => t(`portal.events.details.guests.export.${key}`);
  const pdf = (key) => exported(`pdf.${key}`);
  const perAnswer = (label) => Object.fromEntries(ANSWERS.map((key) => [key, label(key)]));

  const buffer = await renderToBuffer(
    createElement(GuestListDocument, {
      event: {
        title: event.title,
        when: eventMoment(event, locale),
        location: event.location,
        contactPhone: event.contactPhone,
      },
      guests: onlyConfirmed ? rows.filter((row) => row.answer === "confirmed") : rows,
      summary: { ...countAnswers(guests), expected, arrived: entered },
      fonts,
      labels: {
        title: pdf(onlyConfirmed ? "title_confirmed" : "title"),
        contact: pdf("contact"),
        columns: {
          name: pdf("columns.name"),
          contact: pdf("columns.contact"),
          answer: pdf("columns.answer"),
          people: pdf("columns.people"),
          arrived: pdf("columns.arrived"),
          notes: pdf("columns.notes"),
        },
        summary: {
          total: pdf("summary.total"),
          ...perAnswer((key) => t(`common.rsvp.${key}`)),
          expected: pdf("summary.expected"),
          arrived: pdf("summary.arrived"),
        },
        answers: perAnswer((key) => answerLabel(key, t)),
        seats: t("portal.events.details.guests.seats_badge"),
        generatedOn: pdf("generated_on").replace(
          "{date}",
          recordedDay(new Date(), locale, { month: "long" }),
        ),
        page: pdf("page"),
        empty: pdf("empty"),
      },
      locale,
    }),
  );

  const filename = `${exported(onlyConfirmed ? "filename_confirmed" : "filename")}-${slugify(event.title)}.pdf`;

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
