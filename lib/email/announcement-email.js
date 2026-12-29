import { escapeHtml } from "@/lib/invitation/html";
import {
  button,
  emailShell,
  footerLink,
  heading,
  link,
  paragraph,
  paragraphs,
  photo,
  plainText,
  row,
} from "@/lib/email/layout";
import { SITE_URL, WHATSAPP_URL } from "@/lib/site";

/**
 * E-mail d'annonce envoyé depuis l'administration (voir
 * app/actions/campaign.js) aux utilisateurs ou aux contacts invités : un
 * nouveau modèle, une nouveauté.
 *
 * Le texte est saisi par un admin : il est échappé, paragraphe par
 * paragraphe. Chaque e-mail porte le lien de désabonnement de son
 * destinataire.
 */

/**
 * @param {object} data
 * @param {string} [data.name]            nom du destinataire
 * @param {string} data.email             adresse du destinataire
 * @param {string} data.subject
 * @param {string} [data.preheader]
 * @param {string} data.heading
 * @param {string} data.message           texte brut, paragraphes séparés par une ligne vide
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
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const category = template?.categoryLabel;
  const hasButton = Boolean(ctaLabel && ctaUrl);
  const reason = eventTitle
    ? `Vous recevez cet e-mail parce que votre adresse ${email} a été enregistrée parmi les invités de « ${eventTitle} », dont l'invitation a été créée avec Invyra.`
    : `Vous recevez cet e-mail parce que vous avez un compte Invyra avec l'adresse ${email}.`;

  const text = plainText([
    greeting,
    "",
    title,
    "",
    message,
    "",
    hasButton && `${ctaLabel} : ${ctaUrl}`,
    "",
    `Une question ? Écrivez-nous sur WhatsApp : ${WHATSAPP_URL}`,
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
    row(`${paragraph(e(greeting))}\n<div style="height:16px;font-size:0;line-height:0;">&nbsp;</div>\n${paragraphs(message)}`),
    hasButton && row(button({ href: ctaUrl, label: ctaLabel }), { align: "center", top: 34 }),
    row(
      paragraph(`Une question ? Écrivez-nous sur ${link(WHATSAPP_URL, "WhatsApp")}.`, {
        tone: "soft",
        size: 14,
      }),
      { align: "center", top: 32 },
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
