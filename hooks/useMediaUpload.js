"use client";

import { useState } from "react";
import { toast } from "sonner";

import { useTranslation } from "@/lib/i18n/Context";
import { uploadMedia } from "@/lib/media/upload";

/** Message d'un envoi raté, selon le fichier et la cause. */
const ERROR_KEYS = {
  image: { size: "too_large", type: "unsupported" },
  audio: { size: "too_large", type: "unsupported" },
};

/**
 * Envoi d'un fichier et son avancement : `status` vaut null au repos, sinon
 * `{ phase: "processing" | "uploading", progress }`. Un échec s'affiche tout
 * seul.
 *
 * @param {"image"|"audio"} kind
 * @param {(url: string) => void} onUploaded
 */
export function useMediaUpload(kind, onUploaded) {
  const { t } = useTranslation();
  const [status, setStatus] = useState(null);

  async function start(file) {
    if (!file || status) return;
    setStatus({ phase: kind === "image" ? "processing" : "uploading", progress: 0 });
    try {
      const url = await uploadMedia(file, kind, (progress) =>
        setStatus({ phase: "uploading", progress }),
      );
      onUploaded(url);
    } catch (caught) {
      // Le message affiché reste simple : la cause réelle va à la console.
      console.error("[Upload]", kind, caught);
      const key = ERROR_KEYS[kind][caught.message] ?? "upload_error";
      toast.error(t(`portal.editor.${kind === "audio" ? "music" : "image"}.${key}`));
    } finally {
      setStatus(null);
    }
  }

  return { status, start };
}
