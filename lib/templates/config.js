import { safeUrl } from "@/lib/invitation/html";

/**
 * Format de `templates.config` en base. Tout modèle est écrit en HTML, CSS et
 * JavaScript : `{ type: "code", html, css, js, opening, openingCode, fonts,
 * music }`. Les modèles de la galerie et la copie propre à chaque événement
 * ont le même format.
 *
 * Module pur : importé côté serveur (validation, actions) et côté client
 * (éditeurs, aperçus).
 */

/** Valeur de `type` d'un modèle. */
export const CODE_TYPE = "code";

export function isCodeConfig(config) {
  return config?.type === CODE_TYPE;
}

/** Modèle vide : l'éditeur de code le remplit avec le code de départ. */
export function emptyCodeConfig() {
  return { type: CODE_TYPE, html: "", css: "", js: "" };
}

/** Taille maximale de chaque source (HTML, CSS, JS) d'un modèle. */
export const MAX_CODE_LENGTH = 200_000;

/**
 * Ouverture écrite en code : `null` tant qu'elle n'a pas de HTML, auquel cas
 * l'ouverture standard (réglages `opening`) s'applique.
 */
export function normalizeOpeningCode(code) {
  if (!code || typeof code !== "object") return null;
  const result = {};
  for (const key of ["html", "css", "js"]) {
    const value = typeof code[key] === "string" ? code[key] : "";
    // Trop volumineux : ignoré au rendu, refusé à l'enregistrement.
    if (value.length > MAX_CODE_LENGTH) return null;
    result[key] = value;
  }
  return result.html.trim() ? result : null;
}

/**
 * Plateformes d'écoute dont les liens ouvrent une page, jamais un fichier
 * audio : la balise <audio> de l'invitation ne peut pas les lire. Leur son ne
 * peut pas non plus être joué en fond d'une autre page (YouTube interdit de
 * masquer son lecteur ou d'en isoler l'audio). L'hôte importe donc le
 * fichier MP3 de la chanson.
 */
const STREAMING_HOSTS = [
  "youtube.com",
  "youtu.be",
  "youtube-nocookie.com",
  "spotify.com",
  "spotify.link",
  "deezer.com",
  "deezer.page.link",
  "soundcloud.com",
  "music.apple.com",
  "tiktok.com",
  "boomplay.com",
  "audiomack.com",
];

/** Vrai pour un lien de plateforme d'écoute (YouTube, Spotify…). */
export function isStreamingPageUrl(value) {
  const url = safeUrl(value);
  if (!url) return false;
  const host = new URL(url).hostname.toLowerCase();
  return STREAMING_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

/**
 * Musique jouée à l'ouverture de l'invitation : une URL https vers un
 * fichier audio, ou rien. Un lien de plateforme d'écoute, illisible, est
 * écarté (voir isStreamingPageUrl).
 *
 * @returns {{ url: string } | null}
 */
export function normalizeMusic(music) {
  const url = safeUrl(music?.url);
  return url && !isStreamingPageUrl(url) ? { url } : null;
}
