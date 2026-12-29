import { PALETTE } from "@/lib/brand/palette";
import { typesetHtml } from "@/lib/i18n/typography";
import { escapeHtml, safeUrl } from "@/lib/invitation/html";
import { SITE_URL } from "@/lib/site";

/**
 * Socle des e-mails d'Invyra : un papier à en-tête. La marque sur la nuit, une
 * feuille blanche où tout s'aligne à gauche, le pied de page dessous.
 *
 * Contraintes des clients mail : tableaux pour la mise en page, styles en
 * ligne, pas de variables CSS (les couleurs viennent de lib/brand/palette.js),
 * bouton « à l'épreuve d'Outlook » (VML), largeur de 600 px qui se réduit sur
 * mobile.
 *
 * Gmail et Outlook ne chargent pas les polices web : les textes sont composés
 * avec celles que chaque appareil possède, et le nom d'Invyra est une image
 * (design/email.mjs). L'e-mail reçu ressemble ainsi à son aperçu.
 *
 * Les helpers attendent du HTML déjà échappé : c'est à l'appelant d'échapper
 * ce qui vient d'un utilisateur. Apostrophes et espaces insécables sont posées
 * par `emailShell`.
 */

const P = PALETTE;

const SERIF = "Georgia, 'Times New Roman', Times, serif";
const SANS =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Helvetica, Arial, sans-serif";
export const MONO = "'SFMono-Regular', Consolas, 'Courier New', monospace";

/** La feuille, et le filet qui sépare ses parties. */
const SHEET = "#ffffff";
const LINE = P.ivoryShade;

const e = escapeHtml;

/** Marges du contenu ; `px` les réduit sur un téléphone. */
const SIDES = "44px";

/** Une ligne de la feuille. `top` : espace qui la sépare de la précédente. */
export function row(content, { top = 28 } = {}) {
  return `<tr>
  <td class="px" align="left" style="padding:${top}px ${SIDES} 0;text-align:left;">${content}</td>
</tr>`;
}

/** Le titre de l'e-mail. */
export function heading(text) {
  return `<h1 class="title" style="margin:0;font-family:${SERIF};font-size:30px;line-height:38px;font-weight:400;color:${P.paperInk};">${text}</h1>`;
}

/** Un paragraphe. `tone` : « ink » pour ce qui se lit d'abord, « soft » sinon. */
export function paragraph(text, { tone = "ink", size = 16, top = 0 } = {}) {
  const color = tone === "soft" ? P.paperSoft : P.paperInk;
  return `<p style="margin:${top}px 0 0;font-family:${SANS};font-size:${size}px;line-height:${Math.round(size * 1.6)}px;color:${color};">${text}</p>`;
}

/** Texte saisi : paragraphes séparés par une ligne vide, retours conservés. */
export function paragraphs(text, options) {
  return String(text ?? "")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, index) =>
      paragraph(e(block).replace(/\n/g, "<br>"), { ...options, top: index === 0 ? 0 : 16 }),
    )
    .join("\n");
}

export function link(href, label) {
  return `<a href="${e(href)}" target="_blank" style="color:${P.paperFlame};text-decoration:underline;">${label}</a>`;
}

/** Une précision en plus petit, dans la valeur d'une information. */
export function note(text) {
  return `<span style="font-size:14px;line-height:22px;color:${P.paperSoft};">${text}</span>`;
}

/** L'adresse complète, à copier quand le bouton ne s'ouvre pas. */
export function rawLink(href) {
  return paragraph(
    `Le bouton ne s'ouvre pas ? Copiez cette adresse dans votre navigateur : <a href="${e(href)}" style="color:${P.paperSoft};text-decoration:underline;word-break:break-word;overflow-wrap:anywhere;">${e(href)}</a>`,
    { tone: "soft", size: 13 },
  );
}

/**
 * Informations, une par ligne, séparées d'un filet : libellé puis valeur.
 *
 * @param {Array<[string, string] | false | "" | null | undefined>} entries
 *   valeur en HTML déjà échappé ; une entrée vide est ignorée
 */
export function facts(entries) {
  const list = entries.filter(Boolean);
  if (list.length === 0) return "";
  const line = `border-top:1px solid ${LINE};`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-bottom:1px solid ${LINE};">
${list
  .map(
    ([label, value]) => `  <tr>
    <td class="fact" width="104" valign="top" style="width:104px;padding:13px 12px 13px 0;${line}font-family:${SANS};font-size:14px;line-height:24px;color:${P.paperSoft};">${label}</td>
    <td valign="top" style="padding:13px 0;${line}font-family:${SANS};font-size:16px;line-height:24px;color:${P.paperInk};">${value}</td>
  </tr>`,
  )
  .join("\n")}
</table>`;
}

/**
 * Coordonnées côte à côte, en bas de la feuille. Sur un téléphone elles
 * passent l'une sous l'autre d'elles-mêmes, sans règle `@media` : toutes les
 * versions de Gmail ne les lisent pas. Outlook reçoit un tableau.
 *
 * @param {Array<{ label: string, href: string, value: string }>} entries
 *   `label` et `value` en HTML déjà échappé
 */
export function contacts(entries) {
  const cells = entries
    .map(
      ({ label, href, value }) => `<!--[if mso]><td width="250" valign="top"><![endif]--><div style="display:inline-block;width:100%;max-width:250px;padding:0 0 16px;vertical-align:top;font-family:${SANS};">
<span style="display:block;font-size:14px;line-height:22px;color:${P.paperSoft};">${label}</span>
<a href="${e(href)}" target="_blank" style="font-size:17px;line-height:26px;font-weight:600;color:${P.paperInk};text-decoration:none;">${value}</a>
</div><!--[if mso]></td><![endif]-->`,
    )
    .join("");
  return `<tr>
  <td class="px" align="left" style="padding:40px ${SIDES} 0;text-align:left;">
    <div style="padding:22px 0 0;border-top:1px solid ${LINE};font-size:0;"><!--[if mso]><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><![endif]-->${cells}<!--[if mso]></tr></table><![endif]--></div>
  </td>
</tr>`;
}

/**
 * L'action de l'e-mail. Outlook (Windows) ne connaît ni les coins arrondis ni
 * le padding des liens : il reçoit un équivalent VML, dont la largeur suit la
 * longueur du texte.
 */
export function button({ href, label }) {
  const target = e(href);
  const width = Math.min(440, Math.max(200, label.length * 10 + 64));
  return `<!--[if mso]>
<v:rect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${target}" style="height:50px;v-text-anchor:middle;width:${width}px;" stroke="f" fillcolor="${P.paperInk}">
  <w:anchorlock/>
  <center style="color:${SHEET};font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">${e(label)}</center>
</v:rect>
<![endif]-->
<!--[if !mso]><!-->
<a class="button" href="${target}" target="_blank" style="display:inline-block;padding:14px 28px;border-radius:4px;background-color:${P.paperInk};font-family:${SANS};font-size:16px;line-height:22px;font-weight:600;color:${SHEET};text-align:center;text-decoration:none;">${e(label)}</a>
<!--<![endif]-->`;
}

/**
 * Photo sous l'en-tête. Elle est contenue dans un bloc de hauteur limitée :
 * une image en hauteur est coupée en bas plutôt que déformée (`object-fit` est
 * mal pris en charge par les clients mail).
 */
export function photo(url, alt) {
  const src = safeUrl(url ?? "");
  if (!src) return "";
  return `<tr>
  <td style="padding:0;">
    <div style="max-height:380px;overflow:hidden;">
      <img src="${e(src)}" width="600" alt="${e(alt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;">
    </div>
  </td>
</tr>`;
}

/** Lignes d'un message en texte brut ; deux lignes vides de suite n'en font qu'une. */
export function plainText(lines) {
  return lines
    .filter((line) => line !== false && line !== null && line !== undefined)
    .filter((line, index, kept) => line !== "" || (index > 0 && kept[index - 1] !== ""))
    .join("\n");
}

/** Caractères invisibles après le preheader : le client n'y accole pas le début du texte. */
const PREHEADER_FILL = "&#8203;&#8199;&#65279;&#847;".repeat(12);

/**
 * L'en-tête : la marque et le pli cacheté, ou la marque seule quand une photo
 * suit ou que l'e-mail va droit au but. Le texte de remplacement garde le nom
 * d'Invyra lisible quand la messagerie bloque les images.
 */
function letterhead(home, scene) {
  const alt = `font-family:${SERIF};font-size:26px;line-height:34px;color:${P.ivory};`;
  return scene
    ? `<td bgcolor="${P.night900}" style="padding:0;background-color:${P.night900};"><a href="${home}" target="_blank" style="text-decoration:none;"><img src="${home}/brand/email-letterhead.jpg" width="600" alt="Invyra" style="display:block;width:100%;max-width:600px;height:auto;border:0;${alt}"></a></td>`
    : `<td class="px" bgcolor="${P.night900}" style="padding:16px ${SIDES};background-color:${P.night900};"><a href="${home}" target="_blank" style="text-decoration:none;"><img src="${home}/brand/email-logo.png" width="136" height="52" alt="Invyra" style="display:block;width:136px;height:52px;border:0;${alt}"></a></td>`;
}

/**
 * Document complet d'un e-mail : l'en-tête, la feuille, puis le pied de page
 * signé « Développé par Invyra ».
 *
 * @param {object} options
 * @param {string} options.title      titre du document (le sujet)
 * @param {string} options.preheader  aperçu affiché après le sujet
 * @param {string} options.body       lignes <tr> de la feuille (voir `row`, `photo`)
 * @param {boolean} [options.scene]   en-tête illustré (voir `letterhead`)
 * @param {string} [options.footer]   note au-dessus de la signature
 * @param {string} [options.homeUrl]  adresse du site, SITE_URL par défaut
 */
export function emailShell({ title, preheader, body, scene = false, footer = "", homeUrl }) {
  const home = e(String(homeUrl || SITE_URL).replace(/\/+$/, ""));
  const year = new Date().getFullYear();
  const small = `font-family:${SANS};font-size:13px;line-height:21px;color:${P.paperSoft};text-align:left;`;

  return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${e(title)}</title>
<!--[if mso]>
<noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
<style>table, td, p, a, span, div { font-family: Arial, sans-serif !important; } h1 { font-family: Georgia, serif !important; }</style>
<![endif]-->
<style>
  :root { color-scheme:light; }
  body { margin:0; padding:0; background-color:${P.ivory}; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
  img { -ms-interpolation-mode:bicubic; }
  a[x-apple-data-detectors] { color:inherit !important; text-decoration:none !important; }
  @media only screen and (max-width: 640px) {
    .container { width:100% !important; }
    .outer { padding:0 0 32px !important; }
    .px { padding-left:24px !important; padding-right:24px !important; }
    .title { font-size:26px !important; line-height:34px !important; }
    .fact { width:84px !important; }
    .button { display:block !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${P.ivory};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${e(preheader)}${PREHEADER_FILL}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${P.ivory};">
  <tr>
    <td class="outer" align="center" style="padding:32px 10px 44px;">

      <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background-color:${SHEET};">
        <tr>${letterhead(home, scene)}</tr>
        ${typesetHtml(body)}
        <tr><td style="height:44px;font-size:0;line-height:0;">&nbsp;</td></tr>
      </table>

      <!-- Pied de page -->
      <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">
        ${
          footer
            ? `<tr>
          <td class="px" align="left" style="padding:24px ${SIDES} 0;${small}">${typesetHtml(footer)}</td>
        </tr>`
            : ""
        }
        <tr>
          <td class="px" align="left" style="padding:14px ${SIDES} 0;${small}">Développé par <a href="${home}" target="_blank" style="color:${P.paperInk};text-decoration:underline;">Invyra</a> &middot; &copy; ${year}</td>
        </tr>
      </table>

    </td>
  </tr>
</table>
</body>
</html>`;
}

/** Lien du pied de page. */
export function footerLink(href, label) {
  return `<a href="${e(href)}" target="_blank" style="color:${P.paperInk};text-decoration:underline;">${label}</a>`;
}
