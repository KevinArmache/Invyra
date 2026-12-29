import { PALETTE } from "@/lib/brand/palette";
import { escapeHtml, safeUrl } from "@/lib/invitation/html";
import { eventDetails } from "@/lib/email/event-details";
import {
  MONO,
  button,
  emailShell,
  facts,
  heading,
  paragraph,
  plainText,
  row,
} from "@/lib/email/layout";
import { formatTicketCode } from "@/lib/tickets";

/**
 * E-mail envoyé quand un invité confirme sa présence : son billet d'entrée,
 * avec le QR code intégré (pièce jointe en ligne `cid:`, que les clients mail
 * affichent sans la bloquer comme une image distante) et le lien vers la
 * page du billet.
 *
 * Le nombre de personnes n'y figure pas : l'invité le précise souvent juste
 * après avoir confirmé, et la page du billet l'affiche à jour.
 *
 * Toutes les valeurs saisies sont échappées.
 */

/** Identifiant de l'image du QR code dans l'e-mail (voir `attachments`). */
export const TICKET_QR_CID = "ticket-qr@invyra";

/**
 * @param {object} data
 * @param {string} data.guestName
 * @param {string} data.eventTitle
 * @param {Date|string} [data.eventDate]
 * @param {string} [data.eventTime]
 * @param {string} [data.eventLocation]
 * @param {object[]} [data.stops]        étapes de l'itinéraire (lib/itinerary.js)
 * @param {string} [data.directionsLink] page d'itinéraire de l'invité
 * @param {string} data.ticketCode
 * @param {string} data.ticketLink
 * @param {string} data.appUrl
 * @returns {{ subject: string, text: string, html: string }}
 */
export function buildTicketEmail({
  guestName,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  stops,
  directionsLink,
  ticketCode,
  ticketLink,
  appUrl,
}) {
  const e = escapeHtml;
  const guest = String(guestName ?? "").trim();
  const title = String(eventTitle ?? "").trim() || "Notre événement";
  const details = eventDetails({ eventDate, eventTime, eventLocation, stops, directionsLink });
  const href = safeUrl(ticketLink) || ticketLink;
  const code = formatTicketCode(ticketCode);

  const subject = `Votre billet : ${title}`;
  const preheader = `${guest ? `${guest}, votre` : "Votre"} présence est confirmée. Votre billet d'entrée est prêt.`;

  const hello = guest ? `Bonjour ${guest},` : "Bonjour,";
  const intro = "Votre présence est confirmée. Voici votre billet d'entrée.";

  const text = plainText([
    title,
    "",
    hello,
    "",
    intro,
    "",
    `Votre billet : ${href}`,
    `Code du billet : ${code}`,
    "Présentez le QR code de votre billet à l'entrée.",
    "",
    ...details.lines,
    "",
    `Développé par Invyra : ${appUrl}`,
  ]);

  const body = [
    row(heading(e(title)), { top: 40 }),
    row(
      `${paragraph(e(hello))}
${paragraph(intro, { top: 16 })}`,
      { top: 24 },
    ),
    row(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${PALETTE.paperLine};">
  <tr>
    <td align="center" style="padding:24px 16px 22px;text-align:center;">
      <img src="cid:${TICKET_QR_CID}" width="216" height="216" alt="QR code du billet" style="display:block;width:216px;height:216px;margin:0 auto;border:0;">
      <p style="margin:14px 0 0;font-family:${MONO};font-size:17px;line-height:24px;letter-spacing:2.4px;color:${PALETTE.paperInk};">${e(code)}</p>
      ${paragraph("À présenter à l'entrée, sur votre téléphone ou imprimé.", { tone: "soft", size: 14, top: 4 })}
    </td>
  </tr>
</table>`),
    details.entries.length > 0 && row(facts(details.entries), { top: 32 }),
    row(
      `${button({ href, label: "Voir mon billet" })}
${paragraph("Vous pourrez aussi le télécharger en PDF.", { tone: "soft", size: 14, top: 14 })}`,
      { top: 32 },
    ),
  ]
    .filter(Boolean)
    .join("\n");

  const html = emailShell({
    title: subject,
    preheader,
    homeUrl: appUrl,
    body,
    footer: "Ce billet vous est personnel, merci de ne pas le transférer.",
  });

  return { subject, text, html };
}
