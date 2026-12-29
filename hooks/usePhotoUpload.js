"use client";

import { useEffect, useState } from "react";

import { addEventPhoto } from "@/app/actions/memories";
import { prepareImage } from "@/lib/media/prepare-image";
import { readVideo } from "@/lib/media/prepare-video";
import {
  MAX_VIDEO_BYTES,
  POSTER_TYPE,
  isVideoType,
  mediaTypeOf,
  memoryPath,
  uploadErrorCode,
} from "@/lib/media/memories";

/** Au-delà, une vidéo part en plusieurs morceaux, relancés en cas d'échec. */
const MULTIPART_BYTES = 10 * 1024 * 1024;

/** Dimensions d'une image préparée ; vide si le navigateur ne sait pas les lire. */
async function measure(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close?.();
    return size;
  } catch {
    return {};
  }
}

/**
 * Envoi des photos et vidéos d'un invité, l'une après l'autre.
 *
 * Chaque fichier est d'abord vérifié dans le navigateur (format, poids, places
 * restantes) : un refus du stockage n'arrive que sous forme d'un message
 * générique. Une photo est ensuite préparée (prepareImage : 2000 px au plus,
 * JPEG léger) ; une vidéo part telle quelle, avec une image d'aperçu
 * (readVideo). Les fichiers vont directement sur Vercel Blob (le jeton
 * d'invitation sert d'autorisation, voir app/api/upload/route.js), puis sont
 * enregistrés par addEventPhoto.
 *
 * @param {(photo: object) => void} onAdded  après chaque fichier enregistré
 * @returns {{
 *   progress: { done: number, total: number, percent: number | null } | null,
 *   send: (files: FileList, room: { photos: number, videos: number }) =>
 *     Promise<{ added: { photo: number, video: number }, failures: Record<string, string[]> }>,
 * }}  `room` : ce que l'invité peut encore envoyer, les vidéos étant comptées
 *   aussi parmi les photos ; `failures` : noms des fichiers, par cause
 */
export function usePhotoUpload({ token, eventId, onAdded }) {
  const [progress, setProgress] = useState(null);
  const uploading = progress !== null;

  // Quitter la page pendant un envoi l'interromprait.
  useEffect(() => {
    if (!uploading) return;
    function warn(event) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  function options(contentType, extra) {
    return {
      access: "public",
      contentType,
      handleUploadUrl: "/api/upload",
      clientPayload: JSON.stringify({ token }),
      onUploadProgress: ({ percentage }) =>
        setProgress((current) => current && { ...current, percent: percentage }),
      ...extra,
    };
  }

  async function save(blob, details) {
    const result = await addEventPhoto(token, {
      url: blob.url,
      pathname: blob.pathname,
      ...details,
    });
    if (result.error) throw new Error(result.error);
    return result.photo;
  }

  async function sendPhoto(upload, file) {
    const prepared = await prepareImage(file);
    const size = await measure(prepared);
    const blob = await upload(
      memoryPath(eventId, "photo", prepared.type),
      prepared,
      options(prepared.type),
    );
    return save(blob, size);
  }

  async function sendVideo(upload, file) {
    const { poster, ...details } = await readVideo(file);
    const blob = await upload(
      memoryPath(eventId, "video", file.type),
      file,
      options(file.type, { multipart: file.size > MULTIPART_BYTES }),
    );

    // Sans aperçu, la vidéo s'affiche quand même (icône à la place).
    let posterUrl = null;
    if (poster) {
      try {
        const image = await upload(
          memoryPath(eventId, "poster"),
          poster,
          options(POSTER_TYPE, { onUploadProgress: undefined }),
        );
        posterUrl = image.url;
      } catch (error) {
        console.warn("[photos] Aperçu non envoyé :", file.name, error);
      }
    }
    return save(blob, { ...details, posterUrl });
  }

  async function send(files, room) {
    const added = { photo: 0, video: 0 };
    const failures = {};
    const fail = (code, name) => {
      (failures[code] ??= []).push(name);
    };

    const left = { ...room };
    const queue = [];
    for (const original of files) {
      const type = mediaTypeOf(original);
      const video = isVideoType(type);
      // Un sélecteur Android omet parfois le type : il est rétabli.
      const file = original.type === type ? original : new File([original], original.name, { type });

      if (!video && !type.startsWith("image/")) fail("type", file.name);
      else if (video && file.size > MAX_VIDEO_BYTES) fail("video_size", file.name);
      else if (left.photos <= 0) fail("limit", file.name);
      else if (video && left.videos <= 0) fail("video_limit", file.name);
      else {
        left.photos -= 1;
        if (video) left.videos -= 1;
        queue.push({ file, video });
      }
    }
    if (queue.length === 0) return { added, failures };

    setProgress({ done: 0, total: queue.length, percent: null });
    try {
      const { upload } = await import("@vercel/blob/client");
      for (const [index, { file, video }] of queue.entries()) {
        try {
          const photo = await (video ? sendVideo : sendPhoto)(upload, file);
          added[photo.kind] += 1;
          onAdded(photo);
        } catch (error) {
          console.error("[photos] Envoi impossible :", file.name, error);
          const code = uploadErrorCode(error);
          fail(video && code === "size" ? "video_size" : code, file.name);
        }
        setProgress({ done: index + 1, total: queue.length, percent: null });
      }
    } catch (error) {
      // Le module d'envoi n'a pas pu se charger : réseau coupé.
      console.error("[photos]", error);
      for (const { file } of queue) fail("network", file.name);
    } finally {
      setProgress(null);
    }
    return { added, failures };
  }

  return { progress, send };
}
