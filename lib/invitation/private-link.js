import { cache } from "react";

import { shareImage } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";
import { templateLook } from "@/lib/templates/look";
import { toEditableConfig } from "@/lib/templates/validation";

/**
 * Pages ouvertes par un lien secret, sans compte : l'invitation, le billet,
 * l'itinéraire et les souvenirs d'un invité, le lien unique, la liste partagée
 * et l'accueil le jour J.
 */

/** Ces pages portent des noms : aucun moteur de recherche ne les garde. */
const PRIVATE = { index: false, follow: false };

/**
 * Lit ce qu'ouvre un lien, une seule fois par requête : les métadonnées et la
 * page partagent la réponse.
 *
 *   { found }                      trouvé ;
 *   { found: null }                lien inconnu, remplacé ou révoqué : la page
 *                                  ne dit jamais lequel, pour ne rien confirmer
 *                                  à qui devine des adresses ;
 *   { found: null, failed: true }  la base n'a pas répondu (Neon qui se
 *                                  réveille). Surtout pas « lien invalide » :
 *                                  la personne doit pouvoir réessayer.
 *
 * @template T
 * @param {string} name  repère dans les journaux du serveur
 * @param {(token: string) => Promise<T | null>} read
 */
export function linkReader(name, read) {
  return cache(async (token) => {
    try {
      return { found: await read(token) };
    } catch (error) {
      console.error(`[${name}] Chargement impossible :`, error.message);
      return { found: null, failed: true };
    }
  });
}

/** Couleurs et photo principale de l'invitation choisie pour un événement. */
export function eventLook(event) {
  return templateLook(toEditableConfig(event?.invitationTemplate));
}

/**
 * Métadonnées d'une page privée. Partagée dans une conversation, elle montre
 * la photo de l'invitation ou, si son modèle n'en a pas, une enveloppe
 * cachetée. Sans événement (lien inconnu), le titre suffit.
 *
 * @param {object | null | undefined} event
 * @param {{ title: string, description?: string }} texts
 */
export function privateMetadata(event, { title, description }) {
  if (!event) return { title, robots: PRIVATE };
  const { image } = eventLook(event);
  const preview = {
    title,
    description,
    images: [image ? { url: image, alt: event.title } : shareImage("home", event.title)],
  };

  return {
    title: { absolute: title },
    description,
    robots: PRIVATE,
    openGraph: { ...preview, type: "website", siteName: SITE_NAME },
    twitter: { ...preview, card: "summary_large_image" },
  };
}
