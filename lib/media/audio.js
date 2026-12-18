/**
 * Musique d'ouverture des invitations : formats acceptés, poids maximal et
 * type envoyé à Vercel Blob.
 *
 * Module pur, importable côté serveur (app/api/upload/route.js) comme côté
 * client (components/editor/fields.jsx) : les deux côtés appliquent ainsi les
 * mêmes règles.
 *
 * Vercel Blob déduit le type d'un fichier de l'extension de son chemin, pas
 * du type donné par le navigateur : « .aac » devient audio/x-aac, un nom sans
 * extension devient application/octet-stream, et l'envoi est refusé. Le type
 * et l'extension sont donc fixés ici, d'après le fichier, puis envoyés
 * explicitement.
 */

export const AUDIO_PREFIX = "invitations/audio/";

export const MAX_AUDIO_BYTES = 15 * 1024 * 1024;

/** Types acceptés par /api/upload (audio/x-m4a : anciens envois). */
export const AUDIO_TYPES = [
  "audio/mpeg",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
  "audio/ogg",
  "audio/wav",
  "audio/webm",
];

/** Extension de chaque type envoyé. */
const EXTENSIONS = {
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/webm": "webm",
};

/** Formats lus par les navigateurs, par extension de fichier. */
const TYPES_BY_EXTENSION = {
  mp3: "audio/mpeg",
  mpga: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  wav: "audio/wav",
  weba: "audio/webm",
};

/** Variantes données par certains navigateurs ou systèmes. */
const TYPE_ALIASES = {
  "audio/mpeg": "audio/mpeg",
  "audio/mp3": "audio/mpeg",
  "audio/x-mp3": "audio/mpeg",
  "audio/mpeg3": "audio/mpeg",
  "audio/x-mpeg": "audio/mpeg",
  "audio/x-mpeg-3": "audio/mpeg",
  "audio/mp4": "audio/mp4",
  "audio/m4a": "audio/mp4",
  "audio/x-m4a": "audio/mp4",
  "audio/aac": "audio/aac",
  "audio/x-aac": "audio/aac",
  "audio/aacp": "audio/aac",
  "audio/vnd.dlna.adts": "audio/aac",
  "audio/ogg": "audio/ogg",
  "audio/opus": "audio/ogg",
  "audio/wav": "audio/wav",
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/vnd.wave": "audio/wav",
  "audio/webm": "audio/webm",
};

/**
 * Type et extension d'envoi d'un fichier audio, ou null si son format n'est
 * pas lu par les navigateurs. L'extension du nom l'emporte, puis le type
 * donné par le navigateur (vide ou fantaisiste selon les systèmes).
 */
export function audioUploadType(file) {
  const name = String(file?.name ?? "");
  const extension = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
  const type =
    TYPES_BY_EXTENSION[extension] ??
    TYPE_ALIASES[String(file?.type ?? "").toLowerCase()] ??
    null;
  return type ? { type, extension: EXTENSIONS[type] } : null;
}

/** Valeur de l'attribut accept du sélecteur de fichier. */
export const AUDIO_ACCEPT = [
  "audio/*",
  ...Object.keys(TYPES_BY_EXTENSION).map((extension) => `.${extension}`),
].join(",");
