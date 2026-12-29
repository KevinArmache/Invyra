import { PALETTE } from "@/lib/brand/palette";
import { escapeHtml, safeUrl } from "@/lib/invitation/html";
import { eventDetails } from "@/lib/email/event-details";
import {
  MONO,
  button,
  emailShell,
  facts,
  guestName as signedName,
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

/** La perforation entre le billet et ce que l'invité garde. */
const PERFORATION = `<tr>
  <td style="padding:30px 0 0;">
    <div style="height:0;border-top:2px dashed ${PALETTE.paperLine};font-size:0;line-height:0;">&nbsp;</div>
  </td>
</tr>`;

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

  const text = plainText([
    guest ? `Bonjour ${guest},` : "Bonjour,",
    "",
    `Votre présence est confirmée : ${title}.`,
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
    row(
      `${paragraph("Billet d'entrée", { tone: "soft" })}
${heading(e(title), { top: 8 })}`,
      { align: "center", top: 38 },
    ),
    row(
      `${guest ? signedName(e(guest)) : ""}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:12px auto 0;background-color:#ffffff;">
  <tr>
    <td style="padding:8px;"><img src="cid:${TICKET_QR_CID}" width="216" height="216" alt="QR code du billet" style="display:block;width:216px;height:216px;border:0;"></td>
  </tr>
</table>
<p style="margin:14px 0 0;font-family:${MONO};font-size:17px;line-height:24px;letter-spacing:2.4px;color:${PALETTE.paperInk};">${e(code)}</p>
${paragraph("À présenter à l'entrée, sur votre téléphone ou imprimé.", { tone: "soft", size: 14, top: 4 })}`,
      { align: "center", top: 26 },
    ),
    PERFORATION,
    details.entries.length > 0 && row(facts(details.entries), { top: 30 }),
    row(
      `${button({ href, label: "Voir mon billet" })}
${paragraph("Vous pourrez aussi le télécharger en PDF.", { tone: "soft", size: 14, top: 14 })}`,
      { align: "center", top: 32 },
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
