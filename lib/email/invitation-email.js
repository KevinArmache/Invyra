import { escapeHtml, safeUrl } from "@/lib/invitation/html";
import { calendarLink, eventDetails } from "@/lib/email/event-details";
import {
  button,
  emailShell,
  facts,
  heading,
  link,
  paragraph,
  paragraphs,
  photo,
  plainText,
  rawLink,
  row,
} from "@/lib/email/layout";

/**
 * E-mail d'invitation envoyé aux invités, à leur nom : il mène à l'invitation
 * en ligne (voir lib/email/layout.js).
 *
 * Toutes les valeurs saisies (nom de l'invité, titre, lieu…) sont échappées.
 */

/**
 * Photo d'en-tête : l'image d'accueil du modèle, recadrée pour l'e-mail
 * quand elle vient d'Unsplash (1200 × 760, soit 600 px en haute densité),
 * en gardant les visages dans le cadre.
 */
function coverPhoto(url) {
  const safe = safeUrl(url);
  if (!safe) return "";
  try {
    const parsed = new URL(safe);
    if (parsed.hostname === "images.unsplash.com") {
      parsed.searchParams.set("w", "1200");
      parsed.searchParams.set("h", "760");
      parsed.searchParams.set("fit", "crop");
      parsed.searchParams.set("crop", "faces,center");
      parsed.searchParams.set("auto", "format");
      parsed.searchParams.set("q", "75");
    }
    return parsed.href;
  } catch {
    return "";
  }
}

/**
 * @param {object} data
 * @param {string} data.guestName
 * @param {string} data.eventTitle
 * @param {Date|string} [data.eventDate]
 * @param {string} [data.eventTime]      heure en texte libre (« 15h00 »)
 * @param {string} [data.eventLocation]
 * @param {object[]} [data.stops]        étapes de l'itinéraire (lib/itinerary.js)
 * @param {string} [data.directionsLink] page d'itinéraire de l'invité
 * @param {string} [data.dressCode]
 * @param {string} [data.customMessage]  mot de l'organisateur
 * @param {string} [data.contactPhone]   numéro à appeler pour toute question
 * @param {string} [data.imageUrl]       photo d'accueil du modèle
 * @param {string} data.inviteLink
 * @param {string} data.appUrl
 * @returns {{ subject: string, text: string, html: string }}
 */
export function buildInvitationEmail({
  guestName,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  stops,
  directionsLink,
  dressCode,
  customMessage,
  contactPhone,
  imageUrl,
  inviteLink,
  appUrl,
}) {
  const e = escapeHtml;
  const guest = String(guestName ?? "").trim();
  const title = String(eventTitle ?? "").trim() || "Notre événement";
  const details = eventDetails({ eventDate, eventTime, eventLocation, stops, directionsLink });
  const dress = String(dressCode ?? "").trim();
  const message = String(customMessage ?? "").trim();
  const phone = String(contactPhone ?? "").trim();
  const dial = phone.replace(/[^\d+]/g, "");
  const href = safeUrl(inviteLink) || inviteLink;
  const calendar = calendarLink({ title, eventDate, place: details.place, inviteLink: href });

  const subject = `Votre invitation : ${title}`;
  const preheader = `${guest ? `${guest}, votre` : "Votre"} invitation personnelle vous attend. Ouvrez-la pour répondre.`;
  const hello = guest ? `Bonjour ${guest},` : "Bonjour,";
  const intro = "Voici votre invitation personnelle. Vous pourrez y répondre tout de suite.";

  const text = plainText([
    title,
    "",
    hello,
    "",
    intro,
    "",
    message,
    "",
    `Ouvrir mon invitation : ${href}`,
    "",
    ...details.lines,
    dress && `Tenue : ${dress}`,
    phone && `Contact : ${phone}`,
    calendar && `Ajouter à mon agenda : ${calendar}`,
    "",
    "Cette invitation vous est personnelle, merci de ne pas la transférer.",
    `Développé par Invyra : ${appUrl}`,
  ]);

  const body = [
    photo(coverPhoto(imageUrl), title),
    row(heading(e(title)), { top: 40 }),
    row(
      `${paragraph(e(hello))}
${paragraph(intro, { top: 16 })}`,
      { top: 24 },
    ),
    message && row(paragraphs(message), { top: 16 }),
    row(button({ href, label: "Ouvrir mon invitation" })),
    row(
      facts([
        ...details.entries,
        dress && ["Tenue", e(dress)],
        phone && ["Contact", dial ? link(`tel:${dial}`, e(phone)) : e(phone)],
        calendar && ["Agenda", link(calendar, "Ajouter à mon agenda")],
      ]),
      { top: 36 },
    ),
    row(rawLink(href), { top: 24 }),
  ]
    .filter(Boolean)
    .join("\n");

  const html = emailShell({
    title: subject,
    preheader,
    homeUrl: appUrl,
    body,
    footer: "Cette invitation vous est personnelle, merci de ne pas la transférer.",
  });

  return { subject, text, html };
}
