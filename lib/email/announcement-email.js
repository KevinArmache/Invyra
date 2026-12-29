import { escapeHtml } from "@/lib/invitation/html";
import {
  button,
  emailShell,
  facts,
  footerLink,
  heading,
  link,
  note,
  paragraph,
  paragraphs,
  photo,
  plainText,
  row,
} from "@/lib/email/layout";
import { SITE_URL, WHATSAPP_DISPLAY, WHATSAPP_NUMBER, WHATSAPP_URL } from "@/lib/site";

/**
 * E-mail d'annonce envoyé depuis l'administration (voir
 * app/actions/campaign.js) aux utilisateurs ou aux contacts invités : un
 * remerciement, un nouveau modèle, une nouveauté.
 *
 * Le texte est saisi par un admin : il est échappé, paragraphe par
 * paragraphe. Chaque e-mail se termine par le site et le téléphone d'Invyra,
 * et porte le lien de désabonnement de son destinataire.
 */

/** Une formule d'appel seule sur la première ligne : « Madame, Monsieur, ». */
const OWN_GREETING = /^(?:bonjour|bonsoir|madame|monsieur|mesdames|messieurs|ch(?:er|ère)s?)\b[^\n]{0,80},[ \t]*(?:\n|$)/i;

/**
 * @param {object} data
 * @param {string} [data.name]            nom du destinataire
 * @param {string} data.email             adresse du destinataire
 * @param {string} data.subject
 * @param {string} [data.preheader]
 * @param {string} data.heading
 * @param {string} data.message           texte brut, paragraphes séparés par une ligne vide.
 *   S'il s'ouvre sur sa propre formule d'appel, « Bonjour » et le prénom ne
 *   sont pas ajoutés
 * @param {string} [data.ctaLabel]
 * @param {string} [data.ctaUrl]          adresse complète
 * @param {{ name: string, categoryLabel?: string, imageUrl?: string } | null} [data.template]
 * @param {string} data.unsubscribeUrl
 * @param {string} [data.eventTitle]      pour un contact invité : l'événement
 *   où son adresse a été enregistrée. Il n'a pas forcément de compte, le pied
 *   de l'e-mail lui dit d'où vient son adresse
 * @returns {{ subject: string, text: string, html: string }}
 */
export function buildAnnouncementEmail({
  name,
  email,
  subject,
  preheader,
  heading: title,
  message,
  ctaLabel,
  ctaUrl,
  template,
  unsubscribeUrl,
  eventTitle,
}) {
  const e = escapeHtml;
  const firstName = String(name ?? "").trim().split(/\s+/)[0] ?? "";
  const hello = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const letter = OWN_GREETING.test(message) ? message : `${hello}\n\n${message}`;
  const category = template?.categoryLabel;
  const hasButton = Boolean(ctaLabel && ctaUrl);
  const reason = eventTitle
    ? `Vous recevez cet e-mail parce que votre adresse ${email} a été enregistrée parmi les invités de « ${eventTitle} », dont l'invitation a été créée avec Invyra.`
    : `Vous recevez cet e-mail parce que vous avez un compte Invyra avec l'adresse ${email}.`;

  const text = plainText([
    title,
    "",
    letter,
    "",
    hasButton && `${ctaLabel} : ${ctaUrl}`,
    "",
    `Site : ${SITE_URL}`,
    `Téléphone et WhatsApp : ${WHATSAPP_DISPLAY}`,
    "",
    reason,
    `Ne plus recevoir les nouveautés d'Invyra : ${unsubscribeUrl}`,
    `Développé par Invyra : ${SITE_URL}`,
  ]);

  const body = [
    photo(template?.imageUrl, template?.name ?? title),
    row(
      `${category ? paragraph(e(category), { tone: "soft" }) : ""}
${heading(e(title), { top: category ? 8 : 0 })}`,
      { align: "center", top: 38 },
    ),
    row(paragraphs(letter)),
    hasButton && row(button({ href: ctaUrl, label: ctaLabel }), { align: "center", top: 34 }),
    row(
      facts([
        ["Site", link(SITE_URL, e(SITE_URL.replace(/^https?:\/\//, "")))],
        [
          "Téléphone",
          `${link(`tel:+${WHATSAPP_NUMBER}`, WHATSAPP_DISPLAY)}${note(`, aussi sur ${link(WHATSAPP_URL, "WhatsApp")}`)}`,
        ],
      ]),
      { top: 34 },
    ),
  ]
    .filter(Boolean)
    .join("\n");

  const html = emailShell({
    title: subject,
    preheader: preheader || title,
    body,
    footer: `${e(reason)}<br>${footerLink(unsubscribeUrl, "Ne plus recevoir les nouveautés d'Invyra")}`,
  });

  return { subject, text, html };
}
