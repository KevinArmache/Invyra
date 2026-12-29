"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Film, Trash2, X } from "lucide-react";

import ConfirmButton from "@/components/common/ConfirmButton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useTranslation } from "@/lib/i18n/Context";

/** Distance du doigt, en pixels, à partir de laquelle on change de photo. */
const SWIPE = 50;

/**
 * Photo ou vidéo en grand, avec navigation au clavier et au balayage.
 *
 * Une vidéo se lit avec les commandes du navigateur. Son lecteur est recréé
 * à chaque élément (clé), ce qui arrête la lecture quand on passe au suivant
 * ou qu'on ferme. Les flèches et le balayage sont laissés au lecteur quand il
 * a la main, pour qu'on puisse avancer dans la vidéo.
 *
 * @param {number | null} props.index  élément montré, null une fois fermé
 * @param {(item: object) => string} props.label  « Photo de Joël »
 */
export default function MediaViewer({ items, index, label, onIndexChange, onDelete }) {
  const { t } = useTranslation();
  const m = (key) => t(`invite.memories.${key}`);
  const item = index == null ? null : (items[index] ?? null);
  const open = item !== null;
  const isVideo = item?.kind === "video";
  const touchStart = useRef(null);

  const go = useCallback(
    (step) => {
      if (index == null || items.length === 0) return;
      onIndexChange((index + step + items.length) % items.length);
    },
    [index, items.length, onIndexChange],
  );

  useEffect(() => {
    if (!open) return;
    function handleKey(event) {
      if (document.activeElement?.tagName === "VIDEO") return;
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, go]);

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onIndexChange(null)}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="h-dvh max-h-dvh max-w-none gap-0 overflow-hidden rounded-none border-0 bg-ink-950 p-0 sm:max-w-none sm:p-0"
        onTouchStart={(event) => {
          touchStart.current = event.target.closest?.("video")
            ? null
            : (event.touches[0]?.clientX ?? null);
        }}
        onTouchEnd={(event) => {
          if (touchStart.current == null) return;
          const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStart.current;
          if (Math.abs(delta) > SWIPE) go(delta > 0 ? -1 : 1);
          touchStart.current = null;
        }}
      >
        {item && (
          <div className="flex h-full min-h-0 flex-col">
            <div className="flex items-center justify-between gap-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pr-2 pb-2 pl-5">
              <DialogTitle className="min-w-0 truncate pr-0 font-sans text-sm font-medium tracking-normal text-ink-100">
                {label(item)}
              </DialogTitle>
              <div className="flex shrink-0 items-center">
                <Button variant="ghost" size="icon" asChild>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={m("viewer_original")}
                  >
                    <ExternalLink aria-hidden="true" />
                  </a>
                </Button>
                {item.mine && (
                  <ConfirmButton
                    title={m(isVideo ? "delete_video_confirm" : "delete_photo_confirm")}
                    description={m("delete_media_desc")}
                    confirmLabel={m("delete")}
                    destructive
                    onConfirm={() => onDelete(item)}
                  >
                    <Button variant="ghost" size="icon" aria-label={m("delete")}>
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </ConfirmButton>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onIndexChange(null)}
                  aria-label={t("common.close")}
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-20">
              {isVideo ? (
                <VideoPlayer key={item.id} item={item} m={m} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- photo d'invité sur Vercel Blob, l'optimiseur est désactivé
                <img
                  key={item.id}
                  src={item.url}
                  alt={label(item)}
                  className="animate-appear max-h-full max-w-full object-contain"
                />
              )}
              {items.length > 1 && (
                <>
                  <Step icon={ChevronLeft} side="left-3" label={m("viewer_prev")} onClick={() => go(-1)} />
                  <Step icon={ChevronRight} side="right-3" label={m("viewer_next")} onClick={() => go(1)} />
                </>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Photo voisine. Sur téléphone, on balaie. */
function Step({ icon: Icon, side, label, onClick }) {
  return (
    <Button
      variant="outline"
      size="icon-lg"
      onClick={onClick}
      aria-label={label}
      className={`absolute top-1/2 hidden -translate-y-1/2 active:-translate-y-1/2 sm:inline-flex ${side}`}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}

/**
 * Lecteur d'une vidéo. Un format que l'appareil ne lit pas (vidéo HEVC
 * d'iPhone sur certains navigateurs) laisse place à un lien vers le fichier.
 */
function VideoPlayer({ item, m }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex max-w-xs flex-col items-center gap-5 text-center">
        <Film className="size-10 text-ink-400" strokeWidth={1.25} aria-hidden="true" />
        <p className="leading-relaxed text-pretty text-ink-100">{m("video_unplayable")}</p>
        <Button asChild variant="outline">
          <a href={item.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" />
            {m("video_open")}
          </a>
        </Button>
      </div>
    );
  }

  return (
    <video
      src={item.url}
      poster={item.posterUrl || undefined}
      controls
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
      className="animate-appear max-h-full max-w-full bg-black"
    />
  );
}
