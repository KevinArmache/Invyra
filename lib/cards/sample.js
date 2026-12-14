import { cardTokens, normalizeCard } from "@/lib/cards/fields";

/**
 * Titulaire fictif des aperçus de cartes de visite (collection, page d'un
 * modèle tant que le client n'a rien saisi, éditeur, fichiers d'exemple).
 *
 * Module pur, importable côté serveur comme côté client.
 */
export const SAMPLE_CARD = normalizeCard({
  name: "Sophie Mbala",
  title: "Directrice générale",
  company: "Mbala & Associés",
  tagline: "Conseil en gestion et finance",
  phone: "+243 81 234 5678",
  phone2: "+243 99 876 5432",
  email: "sophie@mbala-associes.cd",
  website: "www.mbala-associes.cd",
  address: "12, avenue du Commerce, Gombe, Kinshasa",
});

/**
 * « Événement » des aperçus d'exemple : le moteur papier lit les jetons
 * d'une carte de visite dans `tokens` (voir lib/print/document.js).
 */
export const SAMPLE_CARD_EVENT = Object.freeze({ tokens: cardTokens(SAMPLE_CARD) });
