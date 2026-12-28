import { createHmac, timingSafeEqual } from "node:crypto";

import { SITE_URL } from "@/lib/site";

/**
 * Lien de désabonnement des e-mails d'annonce.
 *
 * Le jeton est un sujet suivi de sa signature HMAC : rien à stocker, et
 * personne ne peut désabonner quelqu'un d'autre sans connaître le secret. Le
 * sujet est l'identifiant du compte, ou, pour un contact invité, celui de
 * l'e-mail reçu (contactSubject) : l'adresse n'apparaît pas dans le lien, et
 * il marche même si la fiche du contact a été supprimée. Ce que chaque sujet
 * désigne est lu par lib/email/subscription.js.
 *
 * Le secret de better-auth sert de clé, avec un préfixe propre à cet
 * usage : une signature d'ici ne vaut rien ailleurs.
 *
 * Module serveur ordinaire, volontairement pas "use server" (voir
 * lib/email/transport.js).
 */

const PURPOSE = "unsubscribe:";

/** Début du sujet d'un contact ; un identifiant de compte n'a pas de « : ». */
const CONTACT_PREFIX = "contact:";

/** Sujet d'un contact invité : le destinataire d'un envoi (EmailCampaignRecipient.id). */
export function contactSubject(recipientId) {
  return `${CONTACT_PREFIX}${recipientId}`;
}

/** @returns {string | null} le destinataire désigné, null pour un compte */
export function contactRecipientId(subject) {
  return subject.startsWith(CONTACT_PREFIX) ? subject.slice(CONTACT_PREFIX.length) : null;
}

function signature(subject) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET est absent de l'environnement.");
  return createHmac("sha256", secret)
    .update(PURPOSE + subject)
    .digest("base64url");
}

/** Jeton de désabonnement d'un compte ou d'un contact. */
export function unsubscribeToken(subject) {
  return `${subject}.${signature(subject)}`;
}

/**
 * @returns {string | null} le sujet, ou null si le jeton est absent, mal
 *   formé ou falsifié
 */
export function verifyUnsubscribeToken(token) {
  if (typeof token !== "string" || token.length > 200) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;

  const subject = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(signature(subject));
  if (given.length !== expected.length) return null;
  return timingSafeEqual(given, expected) ? subject : null;
}

/** Page de désabonnement, ouverte depuis le pied de l'e-mail. */
export function unsubscribeUrl(subject) {
  return `${SITE_URL}/unsubscribe?token=${encodeURIComponent(unsubscribeToken(subject))}`;
}

/**
 * En-têtes du désabonnement en un clic (RFC 8058), qu'exigent Gmail et
 * Yahoo pour les envois groupés : la messagerie affiche son propre bouton
 * « Se désabonner », qui appelle app/api/unsubscribe en POST.
 */
export function unsubscribeHeaders(subject) {
  const token = encodeURIComponent(unsubscribeToken(subject));
  return {
    "List-Unsubscribe": `<${SITE_URL}/api/unsubscribe?token=${token}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}
