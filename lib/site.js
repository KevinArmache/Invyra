/**
 * Coordonnées publiques d'Invyra, en un seul endroit : pied de page,
 * paramètres, données structurées, sitemap. Les tarifs sont dans lib/pricing/.
 *
 * Module pur, importable côté serveur comme côté client. Seules les variables
 * NEXT_PUBLIC_* sont lisibles dans le navigateur : SITE_URL retombe donc sur
 * l'URL de production Vercel côté serveur uniquement.
 */

function siteUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3000";
}

/** Origine publique, sans barre finale. */
export const SITE_URL = siteUrl();

export const SITE_NAME = "Invyra";

/** Fuseau de l'activité : le jour courant, la date d'un envoi ou d'un ajout. */
export const BUSINESS_TIME_ZONE = "Africa/Kinshasa";

/**
 * Contact WhatsApp : support, demandes de réservation, commandes. wa.me attend
 * le numéro international sans « + » ni espace.
 */
export const WHATSAPP_NUMBER = "243816864164";
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;
/** Le même numéro, à lire dans un texte. */
export const WHATSAPP_DISPLAY = `+${WHATSAPP_NUMBER.replace(/\d{3}(?=\d)/g, "$& ")}`;

/** Comptes TikTok et Snapchat, adresse e-mail : affichés au bas de l'accueil. */
export const TIKTOK_HANDLE = "invyra.rdc";
export const TIKTOK_URL = `https://www.tiktok.com/@${TIKTOK_HANDLE}`;
export const SNAPCHAT_HANDLE = "invyrardc";
export const SNAPCHAT_URL = `https://www.snapchat.com/add/${SNAPCHAT_HANDLE}`;
export const CONTACT_EMAIL = "invyrardc@gmail.com";

/**
 * Souvenirs (voir app/actions/memories.js) : photos et vidéos qu'un invité
 * peut partager (MAX_PHOTOS_PER_GUEST compte les deux, dont au plus
 * MAX_VIDEOS_PER_GUEST vidéos), et messages qu'il peut laisser dans le livre
 * d'or.
 */
export const MAX_PHOTOS_PER_GUEST = 30;
export const MAX_VIDEOS_PER_GUEST = 5;
export const MAX_MESSAGES_PER_GUEST = 20;

/** Lien WhatsApp avec un message pré-rempli. */
export function whatsappLink(message) {
  return message
    ? `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`
    : WHATSAPP_URL;
}
