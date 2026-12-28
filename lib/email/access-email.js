import { escapeHtml } from "@/lib/invitation/html";
import {
  BRAND_HEX,
  GOLD_LINE,
  SANS,
  SERIF,
  button,
  emailShell,
  eyebrow,
  ornament,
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

const C = BRAND_HEX;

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
  const validity = `Le lien ne sert qu'une fois et reste valable ${days} jours. S'il ne fonctionne plus, demandez-en un nouveau à l'administrateur.`;

  const text = [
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
  ].join("\n");

  const body = `<tr>
  <td style="height:4px;line-height:4px;font-size:0;background-color:${C.gold};background-image:linear-gradient(90deg, ${C.goldDeep}, ${C.goldBright}, ${C.gold}, ${C.goldBright}, ${C.goldDeep});border-radius:17px 17px 0 0;">&nbsp;</td>
</tr>
<tr>
  <td align="center" class="px" style="padding:44px 48px 0;">
    ${eyebrow("Espace de l'équipe")}
    <h1 class="title" style="margin:14px 0 0;font-family:${SERIF};font-size:34px;line-height:42px;font-weight:400;color:${C.ivory};">Votre accès à&nbsp;Invyra</h1>
    ${ornament()}
  </td>
</tr>
<tr>
  <td class="px" style="padding:26px 48px 0;">
    <p style="margin:0;font-family:${SERIF};font-size:19px;line-height:28px;color:${C.ivory};">${e(greeting)}</p>
    <p style="margin:12px 0 0;font-family:${SANS};font-size:15px;line-height:25px;color:${C.soft};">${e(intro)}</p>
  </td>
</tr>

<!-- Adresse de connexion -->
<tr>
  <td class="px-sm" style="padding:28px 32px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${C.raised};border:1px solid ${GOLD_LINE};border-radius:14px;">
      <tr>
        <td class="px" style="padding:20px 24px;">
          ${eyebrow("Votre adresse de connexion", { align: "left" })}
          <p style="margin:8px 0 0;font-family:${SANS};font-size:16px;line-height:24px;color:${C.ivory};word-break:break-all;">${e(email)}</p>
        </td>
      </tr>
    </table>
  </td>
</tr>

<!-- Appel -->
<tr>
  <td align="center" class="px" style="padding:36px 48px 0;">
    ${button({ href: url, label: "Choisir mon mot de passe", width: 320 })}
  </td>
</tr>
<tr>
  <td align="center" class="px" style="padding:26px 48px 40px;">
    <p style="margin:0;font-family:${SANS};font-size:13px;line-height:21px;color:${C.muted};">${e(validity)}</p>
  </td>
</tr>`;

  const html = emailShell({
    title: subject,
    preheader,
    body,
    footer: `Vous recevez cet e-mail parce que l'administrateur d'Invyra gère un accès pour l'adresse ${e(email)}. Si vous ne l'attendiez pas, ignorez-le.`,
  });

  return { subject, text, html };
}
