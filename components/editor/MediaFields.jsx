"use client";

import { useId, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";

import Field from "@/components/common/Field";
import { useDraft } from "@/components/editor/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMediaUpload } from "@/hooks/useMediaUpload";
import { useTranslation } from "@/lib/i18n/Context";
import { safeUrl } from "@/lib/invitation/html";
import { AUDIO_ACCEPT } from "@/lib/media/audio";
import { isStreamingPageUrl } from "@/lib/templates/config";

/** « Envoi… 42 % ». */
function uploadingLabel(t, status) {
  return t("portal.editor.image.uploading").replace("{n}", String(Math.round(status.progress)));
}

/** Avancement d'un envoi : sa phase et une barre. */
function UploadProgress({ status }) {
  const { t } = useTranslation();
  const processing = status.phase === "processing";
  return (
    <div role="status" className="space-y-2">
      <p className="text-xs text-ink-100">
        {processing ? t("portal.editor.image.processing") : uploadingLabel(t, status)}
      </p>
      <div className="h-1 bg-ink-700">
        <div
          className={`h-full bg-flame transition-[width] duration-300 ${
            processing ? "animate-pulse" : ""
          }`}
          style={{ width: `${processing ? 12 : Math.max(4, status.progress)}%` }}
        />
      </div>
    </div>
  );
}

/** Choix d'un fichier, derrière un bouton : le champ natif reste caché. */
function FileInput({ inputRef, accept, onFile }) {
  return (
    <input
      ref={inputRef}
      type="file"
      accept={accept}
      tabIndex={-1}
      aria-hidden="true"
      className="hidden"
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        onFile(file);
      }}
    />
  );
}

/** Premier fichier image d'un dépôt ou d'un collage. */
function imageFrom(files) {
  return [...(files ?? [])].find((file) => file.type.startsWith("image/"));
}

/**
 * Adresse d'une image glissée depuis une autre page : le navigateur ne donne
 * souvent que son lien.
 */
function linkFrom(transfer) {
  return transfer
    ?.getData("text/uri-list")
    .split(/\r?\n/)
    .find((line) => line && !line.startsWith("#"));
}

/**
 * Image d'un emplacement : un fichier importé (choisi, glissé ou collé), ou un
 * lien. Le lien saisi reste local tant que ce n'est pas une adresse https
 * valide, pour ne pas pousser une image cassée dans l'aperçu.
 */
export function ImageField({ label, value, onChange }) {
  const { t } = useTranslation();
  const i = (key) => t(`portal.editor.image.${key}`);
  const id = useId();
  const inputRef = useRef(null);
  const [draft, setDraft] = useDraft(value);
  // Adresse dont la vignette n'a pas pu se charger : l'icône la remplace.
  const [broken, setBroken] = useState(null);
  const [dragging, setDragging] = useState(false);
  const { status, start } = useMediaUpload("image", onChange);
  const busy = Boolean(status);
  const invalid = Boolean(draft) && !safeUrl(draft);
  const actionLabel = i(value ? "replace" : "upload");

  function choose() {
    if (!busy) inputRef.current?.click();
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    const files = event.dataTransfer?.files;
    const file = imageFrom(files) ?? files?.[0];
    if (file) {
      start(file);
      return;
    }
    const link = linkFrom(event.dataTransfer);
    if (link && safeUrl(link) && !busy) onChange(link.trim());
  }

  return (
    <Field label={label} htmlFor={id}>
      {/* Une image collée (Ctrl+V) n'importe où dans le champ est importée. */}
      <div
        className="space-y-2"
        onPaste={(event) => {
          const file = imageFrom(event.clipboardData?.files);
          if (!file) return;
          event.preventDefault();
          start(file);
        }}
      >
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!busy) setDragging(true);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
          }}
          onDrop={handleDrop}
          className={`flex items-start gap-3.5 rounded-md border border-dashed p-3 transition-colors duration-150 ${
            dragging ? "border-flame bg-flame/5" : "border-ink-500"
          }`}
        >
          <button
            type="button"
            onClick={choose}
            disabled={busy}
            aria-label={actionLabel}
            aria-describedby={`${id}-hint`}
            className="flex aspect-4/3 w-24 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-sm bg-ink-950 text-ink-400 transition-colors hover:text-flame disabled:cursor-wait sm:w-28"
          >
            {value && broken !== value ? (
              // eslint-disable-next-line @next/next/no-img-element -- URL distante arbitraire, l'optimiseur est désactivé
              <img
                src={value}
                alt=""
                onError={() => setBroken(value)}
                className="h-full w-full object-cover"
              />
            ) : (
              <ImagePlus className="size-5" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>

          <div className="min-w-0 flex-1 space-y-2.5">
            {status ? (
              <UploadProgress status={status} />
            ) : (
              <p id={`${id}-hint`} className="text-xs leading-relaxed text-ink-400">
                <span className="block text-ink-100">{i("drop_title")}</span>
                {i("drop_hint")}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-1">
              <Button variant="outline" size="sm" type="button" onClick={choose} disabled={busy}>
                <Upload aria-hidden="true" />
                {actionLabel}
              </Button>
              {value && (
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  onClick={() => onChange("")}
                  disabled={busy}
                >
                  {i("remove")}
                </Button>
              )}
            </div>
          </div>
          <FileInput inputRef={inputRef} accept="image/*" onFile={start} />
        </div>

        <Input
          id={id}
          value={draft}
          placeholder={i("url_placeholder")}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={(event) => {
            const next = event.target.value;
            setDraft(next);
            if (!next || safeUrl(next)) onChange(next.trim());
          }}
        />
        {invalid && (
          <p id={`${id}-error`} className="text-xs text-destructive">
            {i("invalid_url")}
          </p>
        )}
      </div>
    </Field>
  );
}

/**
 * Musique jouée quand l'invité ouvre son invitation : fichier importé ou lien
 * direct vers un fichier audio (https). Un lien YouTube, Spotify… ouvre une
 * page et non un fichier : il est signalé et n'est pas enregistré (voir
 * isStreamingPageUrl).
 */
export function MusicField({ value, onChange }) {
  const { t } = useTranslation();
  const m = (key) => t(`portal.editor.music.${key}`);
  const id = useId();
  const inputRef = useRef(null);
  const [draft, setDraft] = useDraft(value ?? "");
  const { status, start } = useMediaUpload("audio", onChange);
  const streaming = isStreamingPageUrl(draft);
  const invalid = Boolean(draft) && (!safeUrl(draft) || streaming);

  return (
    <Field label={m("label")} htmlFor={id} hint={m("hint")}>
      {value && (
        <div className="flex items-center gap-1">
          <audio controls src={value} className="h-10 min-w-0 flex-1" />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onChange("")}
            aria-label={m("remove")}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      )}
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          placeholder={m("placeholder")}
          aria-invalid={invalid || undefined}
          aria-describedby={streaming ? `${id}-error` : undefined}
          onChange={(event) => {
            const next = event.target.value;
            setDraft(next);
            if (!next || (safeUrl(next) && !isStreamingPageUrl(next))) onChange(next.trim());
          }}
        />
        <FileInput inputRef={inputRef} accept={AUDIO_ACCEPT} onFile={start} />
        <Button
          type="button"
          variant="outline"
          disabled={Boolean(status)}
          onClick={() => inputRef.current?.click()}
        >
          {status ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Upload aria-hidden="true" />
          )}
          {status ? uploadingLabel(t, status) : t("portal.editor.image.upload")}
        </Button>
      </div>
      {streaming && (
        <p id={`${id}-error`} role="alert" className="text-xs leading-relaxed text-destructive">
          {m("streaming_link")}
        </p>
      )}
    </Field>
  );
}
