"use client";

import { useId, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { isImageDataUrl } from "@/lib/cards/fields";
import { useTranslation } from "@/lib/i18n/Context";

/** Plus grand côté de l'image réduite (px) : net à 600 dpi sur 30 mm. */
const MAX_SIDE = 800;

/**
 * Réduit l'image choisie dans le navigateur et la rend en data URL : un
 * logo en PNG (transparence gardée), une photo en JPEG (plus léger).
 */
async function shrink(file, kind) {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = reject;
      element.src = url;
    });
    // Un SVG sans dimensions annonce 0 × 0 : on le dessine en carré.
    const width = image.naturalWidth || MAX_SIDE;
    const height = image.naturalHeight || MAX_SIDE;
    const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (kind === "photo") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    let data = canvas.toDataURL(kind === "photo" ? "image/jpeg" : "image/png", 0.86);
    // Un logo photographique peut être lourd en PNG : on retombe sur WebP.
    if (!isImageDataUrl(data)) data = canvas.toDataURL("image/webp", 0.86);
    return isImageDataUrl(data) ? data : null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Logo ou photo du titulaire, pour l'aperçu seulement : l'image reste sur
 * l'appareil du client, qui nous l'envoie avec sa commande sur WhatsApp.
 *
 * @param {"logo"|"photo"} props.kind
 * @param {string} props.value      data URL, ou ""
 * @param {(value: string) => void} props.onChange
 */
export default function ImagePicker({ kind, value, onChange }) {
  const { t } = useTranslation();
  const c = (key) => t(`business_cards.image.${key}`);
  const nameId = useId();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(changeEvent) {
    const file = changeEvent.target.files?.[0];
    changeEvent.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(c("error_type"));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await shrink(file, kind);
      if (data) onChange(data);
      else setError(c("error_read"));
    } catch {
      setError(c("error_read"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div role="group" aria-labelledby={nameId} className="min-w-0">
      <p id={nameId} className="text-sm font-medium text-ink-100">
        {c(`${kind}_label`)}
      </p>
      <div className="mt-3 flex items-center gap-4">
        <span
          className={`flex size-16 shrink-0 items-center justify-center overflow-hidden border border-ink-600 bg-ink-850 ${
            kind === "photo" ? "rounded-full" : ""
          }`}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- image locale (data URL), jamais optimisée
            <img
              src={value}
              alt=""
              className={`size-full ${kind === "photo" ? "object-cover" : "object-contain p-1.5"}`}
            />
          ) : (
            <ImagePlus className="size-5 text-ink-400" aria-hidden="true" />
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,image/heic,image/heif"
            className="sr-only"
            aria-label={c(`${kind}_label`)}
            tabIndex={-1}
            onChange={handleFile}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
          >
            {busy ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus aria-hidden="true" />
            )}
            {value ? c("replace") : c(`${kind}_add`)}
          </Button>
          {value && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
              <X aria-hidden="true" />
              {c("remove")}
            </Button>
          )}
        </div>
      </div>
      <p
        aria-live="polite"
        className="text-xs leading-relaxed text-pretty text-negative not-empty:mt-3"
      >
        {error}
      </p>
    </div>
  );
}
