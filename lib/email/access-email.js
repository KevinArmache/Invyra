import { escapeHtml } from "@/lib/invitation/html";
import {
  button,
  emailShell,
  heading,
  paragraph,
  plainText,
  rawLink,
  row,
} from "@/lib/email/layout";
import { SITE_URL } from "@/lib/site";

/**
 * E-mail du lien d'activation, envoyé par l'administrateur à un membre de
 * l'équipe (voir emailAccessLink dans app/actions/admin.js) : pour un premier
 * accès comme pour un mot de passe oublié.
 *
 * Un mot de passe n'est jamais envoyé par e-mail, seulement ce lien, qui ne
 * sert qu'une fois.
 */

/**
 * @param {object} data
 * @param {string} [data.name]  nom saisi par l'administrateur
 * @param {string} data.email   adresse de connexion
 * @param {string} data.url     lien d'activation
 * @param {number} data.days    durée de validité du lien, en jours
 * @returns {{ subject: string, text: string, html: string }}
 */
export function buildAccessEmail({ name, email, url, days }) {
  const e = escapeHtml;
  const firstName = String(name ?? "").trim().split(/\s+/)[0] ?? "";

  const subject = "Votre accès à Invyra";
  const preheader = `Choisissez votre mot de passe pour vous connecter. Ce lien est valable ${days} jours.`;
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const intro =
    "L'administrateur d'Invyra vous envoie ce lien pour choisir votre mot de passe et ouvrir votre espace.";
  const validity = `Ce lien ne sert qu'une fois et reste valable ${days} jours. S'il ne fonctionne plus, demandez-en un nouveau à l'administrateur.`;

  const text = plainText([
    greeting,
    "",
    intro,
    "",
    `Choisir mon mot de passe : ${url}`,
    `Votre adresse de connexion : ${email}`,
    "",
    validity,
    "",
    `Développé par Invyra : ${SITE_URL}`,
  ]);

  const body = [
    row(heading("Votre accès à&nbsp;Invyra"), { align: "center", top: 42 }),
    row(
      `${paragraph(e(greeting))}
${paragraph(e(intro), { top: 12 })}
${paragraph(`Vous vous connecterez avec l'adresse <strong>${e(email).replace("@", "@<wbr>")}</strong>.`, { top: 12 })}`,
    ),
    row(button({ href: url, label: "Choisir mon mot de passe" }), { align: "center", top: 34 }),
    row(paragraph(e(validity), { tone: "soft", size: 14 }), { top: 30 }),
    row(rawLink(url), { top: 14 }),
  ].join("\n");

  const html = emailShell({
    title: subject,
    preheader,
    body,
    footer: `Vous recevez cet e-mail parce que l'administrateur d'Invyra gère un accès pour l'adresse ${e(email)}. Si vous ne l'attendiez pas, ignorez-le.`,
  });

  return { subject, text, html };
}
