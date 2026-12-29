import { AUDIO_PREFIX, MAX_AUDIO_BYTES, audioUploadType } from "@/lib/media/audio";
import { extensionFor } from "@/lib/media/memories";
import { prepareImage } from "@/lib/media/prepare-image";

/** Essais d'envoi d'un fichier avant d'abandonner. */
const UPLOAD_ATTEMPTS = 3;

/**
 * Fichier prêt à partir : contenu, chemin et type. Une image est d'abord
 * préparée (voir prepareImage) : redimensionnée et allégée, quelle que soit sa
 * taille d'origine.
 *
 * Le type et l'extension du chemin viennent du contenu, jamais du nom du
 * fichier : Vercel Blob juge le type sur l'extension et refusait un « .aac »,
 * un « .jfif » ou un nom sans extension (voir lib/media/audio.js).
 */
async function prepare(file, kind) {
  if (kind === "image") {
    const body = await prepareImage(file);
    return {
      body,
      contentType: body.type,
      pathname: `invitations/image.${extensionFor(body.type)}`,
    };
  }
  const audio = audioUploadType(file);
  if (!audio) throw new Error("type");
  if (file.size > MAX_AUDIO_BYTES) throw new Error("size");
  return {
    body: file,
    contentType: audio.type,
    pathname: `${AUDIO_PREFIX}audio.${audio.extension}`,
  };
}

/**
 * Envoie une image ou un son d'invitation vers Vercel Blob, par /api/upload.
 *
 * Le SDK renvoie tout le fichier jusqu'à 10 fois, avec des pauses qui
 * doublent, quand l'envoi échoue sans réponse lisible : coupure réseau, ou
 * refus du stockage sans en-tête CORS (stockage privé, par exemple). La barre
 * restait alors à 100 % une vingtaine de minutes. Un nouvel essai se repère à
 * la progression qui repart vers le bas : au-delà de UPLOAD_ATTEMPTS essais,
 * l'envoi est abandonné et l'erreur s'affiche.
 *
 * @param {File} file
 * @param {"image"|"audio"} kind
 * @param {(percentage: number) => void} [onProgress]  appelé au début de
 *   l'envoi (0), puis au fil de l'eau
 * @returns {Promise<string>} l'adresse publique
 * @throws {Error} « type » ou « size » si le fichier ne convient pas
 */
export async function uploadMedia(file, kind, onProgress) {
  const { body, contentType, pathname } = await prepare(file, kind);
  const { upload } = await import("@vercel/blob/client");
  const controller = new AbortController();
  let attempts = 1;
  let lastLoaded = 0;
  onProgress?.(0);
  const blob = await upload(pathname, body, {
    access: "public",
    contentType,
    handleUploadUrl: "/api/upload",
    abortSignal: controller.signal,
    onUploadProgress: ({ loaded, percentage }) => {
      if (loaded < lastLoaded) {
        attempts += 1;
        if (attempts > UPLOAD_ATTEMPTS) controller.abort();
      }
      lastLoaded = loaded;
      onProgress?.(percentage);
    },
  });
  return blob.url;
}
