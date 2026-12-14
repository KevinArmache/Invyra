import QRCode from "qrcode";

import { QR_OPTIONS } from "@/lib/qr-svg";

/**
 * Fiche contact (vCard 3.0) d'une carte de visite, et son QR code : scanné
 * avec un téléphone, il propose d'enregistrer le titulaire dans les
 * contacts.
 *
 * Module pur, importable côté serveur comme côté client.
 */

/** Échappement des valeurs vCard (RFC 2426) : \ , ; et retours à la ligne. */
function escapeValue(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");
}

/** Une adresse web complète, pour le champ URL. */
function absoluteUrl(value) {
  if (!value) return "";
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

/**
 * @param {object} card  informations du titulaire (lib/cards/fields.js)
 * @returns {string} la fiche, ou "" sans nom ni moyen de contact
 */
export function buildVCard(card) {
  if (!card?.name && !card?.phone && !card?.email) return "";
  const words = String(card.name ?? "").split(" ").filter(Boolean);
  const first = words[0] ?? "";
  const last = words.slice(1).join(" ");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeValue(last)};${escapeValue(first)};;;`,
    `FN:${escapeValue(card.name || card.company || card.email)}`,
    card.company && `ORG:${escapeValue(card.company)}`,
    card.title && `TITLE:${escapeValue(card.title)}`,
    card.phone && `TEL;TYPE=CELL:${escapeValue(card.phone)}`,
    card.phone2 && `TEL;TYPE=WORK:${escapeValue(card.phone2)}`,
    card.email && `EMAIL;TYPE=INTERNET:${escapeValue(card.email)}`,
    card.email2 && `EMAIL;TYPE=INTERNET:${escapeValue(card.email2)}`,
    card.website && `URL:${escapeValue(absoluteUrl(card.website))}`,
    card.address && `ADR;TYPE=WORK:;;${escapeValue(card.address)};;;;`,
    "END:VCARD",
  ];
  return lines.filter(Boolean).join("\r\n");
}

/**
 * QR code de la fiche contact, en SVG. Correction « L » : une fiche est
 * longue, et le code doit rester lisible à 15 mm de côté.
 *
 * @returns {Promise<string | null>}
 */
export async function cardQrSvg(card) {
  const vcard = buildVCard(card);
  if (!vcard) return null;
  return QRCode.toString(vcard, { ...QR_OPTIONS, errorCorrectionLevel: "L", type: "svg" });
}
