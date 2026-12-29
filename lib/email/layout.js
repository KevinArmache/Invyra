import { PALETTE } from "@/lib/brand/palette";
import { typesetHtml } from "@/lib/i18n/typography";
import { escapeHtml, safeUrl } from "@/lib/invitation/html";
import { SITE_URL } from "@/lib/site";

/**
 * Socle des e-mails d'Invyra : un carton ivoire au double filet gravé, posé
 * sur la nuit de la salle. Un e-mail est un courrier, quel que soit son
 * destinataire : tous ont la même allure.
 *
 * Contraintes des clients mail : tableaux pour la mise en page, styles en
 * ligne, pas de variables CSS (les couleurs viennent de lib/brand/palette.js),
 * bouton « à l'épreuve d'Outlook » (VML), largeur de 600 px qui se réduit sur
 * mobile.
 *
 * Les helpers attendent du HTML déjà échappé : c'est à l'appelant d'échapper
 * ce qui vient d'un utilisateur. Apostrophes et espaces insécables sont posées
 * par `emailShell`.
 */

const P = PALETTE;

/**
 * Les polices du site, quand le client mail charge les polices web (Apple
 * Mail, iOS) ; sinon la police du système la plus proche. La plume ne sert
 * qu'au nom de l'invité.
 */
export const SERIF =
  "'Imbue', 'Bodoni 72', Didot, 'Bodoni MT', 'Times New Roman', Times, serif";
export const SANS =
  "'Commissioner', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const SCRIPT = "'Pinyon Script', 'Snell Roundhand', Gabriola, cursive";
export const MONO = "'Geist Mono', 'SFMono-Regular', Consolas, 'Courier New', monospace";

const FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Commissioner:wght@400;600&family=Geist+Mono&family=Imbue:opsz,wght@10..100,300&family=Pinyon+Script&display=swap";

const e = escapeHtml;

/** Marges du contenu ; `px` les réduit sur un téléphone. */
const SIDES = "44px";

/** Une ligne du carton. `top` : espace qui la sépare de la précédente. */
export function row(content, { align = "left", top = 28 } = {}) {
  return `<tr>
  <td class="px" align="${align}" style="padding:${top}px ${SIDES} 0;text-align:${align};">${content}</td>
</tr>`;
}

/** Le grand titre du carton. */
export function heading(text, { top = 0 } = {}) {
  return `<h1 class="title" style="margin:${top}px 0 0;font-family:${SERIF};font-size:46px;line-height:48px;font-weight:300;letter-spacing:-0.4px;color:${P.paperInk};">${text}</h1>`;
}

/** Le nom de l'invité, à la plume. */
export function guestName(text) {
  return `<p class="script" style="margin:0;font-family:${SCRIPT};font-size:38px;line-height:46px;color:${P.paperInk};">${text}</p>`;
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
    `Le bouton ne s'ouvre pas ? Copiez cette adresse dans votre navigateur : <a href="${e(href)}" style="color:${P.paperSoft};text-decoration:underline;word-break:break-all;">${e(href)}</a>`,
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
  const line = `border-top:1px solid ${P.paperLine};`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-bottom:1px solid ${P.paperLine};">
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
 * L'action du carton. Outlook (Windows) ne connaît ni les coins arrondis ni
 * le padding des liens : il reçoit un équivalent VML, dont la largeur suit la
 * longueur du texte.
 */
export function button({ href, label }) {
  const target = e(href);
  const width = Math.min(440, Math.max(220, label.length * 10 + 80));
  return `<!--[if mso]>
<v:rect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${target}" style="height:54px;v-text-anchor:middle;width:${width}px;" stroke="f" fillcolor="${P.paperInk}">
  <w:anchorlock/>
  <center style="color:${P.ivory};font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">${e(label)}</center>
</v:rect>
<![endif]-->
<!--[if !mso]><!-->
<a href="${target}" target="_blank" style="display:inline-block;padding:16px 34px;border-radius:9px;corner-shape:scoop;background-color:${P.paperInk};font-family:${SANS};font-size:16px;line-height:22px;font-weight:600;color:${P.ivory};text-decoration:none;">${e(label)}</a>
<!--<![endif]-->`;
}

/**
 * Photo en tête du carton. Elle est contenue dans un bloc de hauteur limitée :
 * une image en hauteur est coupée en bas plutôt que déformée (`object-fit` est
 * mal pris en charge par les clients mail).
 */
export function photo(url, alt) {
  const src = safeUrl(url ?? "");
  if (!src) return "";
  return `<tr>
  <td style="padding:0;">
    <div style="max-height:380px;overflow:hidden;">
      <img src="${e(src)}" width="576" alt="${e(alt)}" style="display:block;width:100%;max-width:576px;height:auto;border:0;">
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
 * Document complet d'un e-mail : la marque, le carton, puis le pied de page
 * signé « Développé par Invyra ».
 *
 * @param {object} options
 * @param {string} options.title      titre du document (le sujet)
 * @param {string} options.preheader  aperçu affiché après le sujet
 * @param {string} options.body       lignes <tr> du carton (voir `row`, `photo`)
 * @param {string} [options.footer]   note au-dessus de la signature
 * @param {string} [options.homeUrl]  adresse du site, SITE_URL par défaut
 */
export function emailShell({ title, preheader, body, footer = "", homeUrl }) {
  const home = e(String(homeUrl || SITE_URL).replace(/\/+$/, ""));
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${e(title)}</title>
<!--[if !mso]><!-->
<link rel="stylesheet" href="${FONTS_HREF}">
<!--<![endif]-->
<!--[if mso]>
<noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
<style>table, td, p, a, span { font-family: Arial, sans-serif !important; } h1, .script { font-family: 'Times New Roman', serif !important; }</style>
<![endif]-->
<style>
  body { margin:0; padding:0; background-color:${P.night900}; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
  img { -ms-interpolation-mode:bicubic; }
  a[x-apple-data-detectors] { color:inherit !important; text-decoration:none !important; }
  @media only screen and (max-width: 640px) {
    .container { width:100% !important; }
    .frame { padding:7px !important; }
    .px { padding-left:20px !important; padding-right:20px !important; }
    .title { font-size:38px !important; line-height:40px !important; }
    .fact { width:84px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:${P.night900};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${e(preheader)}${PREHEADER_FILL}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${P.night900};">
  <tr>
    <td align="center" style="padding:30px 10px 44px;">

      <!-- Marque -->
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
        <tr>
          <td valign="middle" style="padding:0 0 22px;">
            <a href="${home}" target="_blank" style="text-decoration:none;"><img src="${home}/apple-icon.png" width="48" height="48" alt="" style="display:block;width:48px;height:48px;border:0;"></a>
          </td>
          <td valign="middle" style="padding:0 0 22px 2px;">
            <a href="${home}" target="_blank" style="font-family:${SERIF};font-size:32px;line-height:48px;font-weight:300;color:${P.ivory};text-decoration:none;">Invyra</a>
          </td>
        </tr>
      </table>

      <!-- Carton : l'ivoire, puis les deux filets gravés -->
      <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background-color:${P.ivory};border-radius:4px;">
        <tr>
          <td class="frame" style="padding:9px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${P.metal};">
              <tr>
                <td style="padding:3px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid ${P.paperLine};">
                    ${typesetHtml(body)}
                    <tr><td style="height:40px;font-size:0;line-height:0;">&nbsp;</td></tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <!-- Pied de page -->
      <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">
        ${
          footer
            ? `<tr>
          <td align="center" class="px" style="padding:26px 44px 0;font-family:${SANS};font-size:13px;line-height:21px;color:${P.night300};">${typesetHtml(footer)}</td>
        </tr>`
            : ""
        }
        <tr>
          <td align="center" style="padding:18px 24px 0;font-family:${SANS};font-size:13px;line-height:21px;color:${P.night400};">Développé par <a href="${home}" target="_blank" style="color:${P.flame};text-decoration:none;">Invyra</a> &middot; &copy; ${year}</td>
        </tr>
      </table>

    </td>
  </tr>
</table>
</body>
</html>`;
}

/** Lien du pied de page, sur la nuit. */
export function footerLink(href, label) {
  return `<a href="${e(href)}" target="_blank" style="color:${P.night100};text-decoration:underline;">${label}</a>`;
}
