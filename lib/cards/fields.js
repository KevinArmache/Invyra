/**
 * Cartes de visite : les informations du titulaire et les jetons qu'elles
 * remplissent dans un modèle (Template `medium: "card"`).
 *
 * Un modèle de carte de visite est un modèle papier (lib/print/config.js)
 * d'une seule pièce, au format `card-85x55` ou `card-55x85`. Ses faces
 * utilisent ces jetons à la place de ceux d'un événement :
 *
 *   {{FULL_NAME}} {{FIRST_NAME}} {{LAST_NAME}} {{INITIALS}}
 *   {{JOB_TITLE}} {{COMPANY}} {{TAGLINE}}
 *   {{PHONE}} {{PHONE_ALT}} {{EMAIL}} {{EMAIL_ALT}} {{WEBSITE}} {{ADDRESS}}
 *   {{LOGO_URL}}   logo ajouté par le client (data URL), sinon vide :
 *                  `<img src="{{LOGO_URL}}" data-if="LOGO_URL">` et un
 *                  monogramme `data-if="!LOGO_URL"` à la place ;
 *   {{CARD_QR}}    QR code de la fiche contact (lib/cards/vcard.js).
 *
 * Une photo (portrait du titulaire) est une `<img>` https du modèle : la
 * photo du client la remplace avec withPhotos (lib/print/config.js).
 *
 * Module pur, importable côté serveur comme côté client.
 */

/** Champs, dans l'ordre du formulaire. `max` : longueur maximale. */
export const CARD_FIELDS = [
  { key: "name", max: 40, autoComplete: "name" },
  { key: "title", max: 50, autoComplete: "organization-title" },
  { key: "company", max: 50, autoComplete: "organization" },
  { key: "tagline", max: 60 },
  { key: "phone", max: 24, type: "tel", autoComplete: "tel" },
  { key: "phone2", max: 24, type: "tel" },
  { key: "email", max: 60, type: "email", autoComplete: "email" },
  { key: "email2", max: 60, type: "email" },
  { key: "website", max: 50, type: "url", autoComplete: "url" },
  { key: "address", max: 90, autoComplete: "street-address" },
];

const FIELD_KEYS = CARD_FIELDS.map((field) => field.key);

/** Caractères de contrôle (retours à la ligne compris) : jamais sur une carte. */
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g;

function clean(value, max) {
  return String(value ?? "")
    .replace(CONTROL, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** Informations du titulaire : champs connus, nettoyés et bornés. */
export function normalizeCard(input) {
  return Object.fromEntries(
    CARD_FIELDS.map(({ key, max }) => [key, clean(input?.[key], max)]),
  );
}

export function isEmptyCard(card) {
  return FIELD_KEYS.every((key) => !card?.[key]);
}

/**
 * Informations lues dans l'adresse d'une page (le lien de commande rouvre
 * la carte du client). Accepte des URLSearchParams ou les `searchParams`
 * d'une page Next (valeurs simples ou tableaux).
 */
export function cardFromQuery(query) {
  const read = (key) => {
    const value = typeof query?.get === "function" ? query.get(key) : query?.[key];
    return Array.isArray(value) ? value[0] : value;
  };
  return normalizeCard(Object.fromEntries(FIELD_KEYS.map((key) => [key, read(key)])));
}

/** Les champs renseignés, en paramètres d'URL (« name=…&phone=… »). */
export function cardToQuery(card) {
  const params = new URLSearchParams();
  for (const key of FIELD_KEYS) if (card?.[key]) params.set(key, card[key]);
  return params.toString();
}

/** « https://www.site.cd/ » → « www.site.cd » : ce qu'on imprime. */
export function displayWebsite(value) {
  return String(value ?? "")
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
}

/** Initiales du titulaire : « Sophie Mbala » → « SM ». */
export function initialsOf(name) {
  const words = String(name ?? "")
    .split(/[\s-]+/)
    .filter(Boolean);
  if (words.length === 0) return "";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return `${first}${last}`.toUpperCase();
}

/**
 * Logo ou photo ajoutés par le client : une image réduite dans son
 * navigateur (voir components/cards/ImagePicker.jsx), jamais une adresse
 * externe. Taille bornée : la data URL voyage jusqu'au fichier HD.
 */
export const MAX_IMAGE_DATA_URL = 1_500_000;
const IMAGE_DATA_URL = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;

export function isImageDataUrl(value) {
  return (
    typeof value === "string" &&
    value.length <= MAX_IMAGE_DATA_URL &&
    IMAGE_DATA_URL.test(value)
  );
}

/**
 * Jetons d'un modèle de carte de visite (voir l'en-tête du fichier), à
 * passer au moteur papier dans `event.tokens` (lib/print/document.js).
 *
 * @param {object} card  informations du titulaire (normalizeCard)
 * @param {{ logo?: string }} [images]  logo du client (data URL)
 */
export function cardTokens(card, { logo = "" } = {}) {
  const name = card?.name ?? "";
  const [first = "", ...rest] = name.split(" ").filter(Boolean);
  return {
    FULL_NAME: name,
    FIRST_NAME: first,
    LAST_NAME: rest.join(" "),
    INITIALS: initialsOf(name),
    JOB_TITLE: card?.title ?? "",
    COMPANY: card?.company ?? "",
    TAGLINE: card?.tagline ?? "",
    PHONE: card?.phone ?? "",
    PHONE_ALT: card?.phone2 ?? "",
    EMAIL: card?.email ?? "",
    EMAIL_ALT: card?.email2 ?? "",
    WEBSITE: displayWebsite(card?.website),
    ADDRESS: card?.address ?? "",
    LOGO_URL: isImageDataUrl(logo) ? logo : "",
  };
}

/**
 * Images qu'un modèle sait recevoir : un logo (jeton {{LOGO_URL}}) et/ou
 * une photo (une `<img>` https, remplacée par withPhotos).
 */
export function cardImageSlots(config) {
  const html = (config?.pieces ?? [])
    .flatMap((piece) => Object.values(piece.faces ?? {}))
    .join("\n");
  return {
    logo: html.includes("{{LOGO_URL}}"),
    photo: /<img\b[^>]*\ssrc\s*=\s*["']https:\/\//i.test(html),
  };
}
