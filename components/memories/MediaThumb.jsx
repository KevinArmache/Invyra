import { Film, Play } from "lucide-react";

import { formatDuration } from "@/lib/media/memories";

/**
 * Vignette carrée d'un souvenir, pour le mur des invités (PhotoWall) et
 * l'onglet de modération de l'hôte (TabMemories). Remplit son parent, qui lui
 * donne un nom.
 *
 * Une vidéo n'est jamais chargée dans la grille : son aperçu (posterUrl)
 * la remplace, avec un repère de lecture et sa durée. Sans aperçu (vidéo que
 * le navigateur de l'invité n'a pas su lire), une icône en tient lieu.
 */
export default function MediaThumb({ item, className = "" }) {
  const isVideo = item.kind === "video";
  const src = isVideo ? item.posterUrl : item.url;

  return (
    <span className={`relative block size-full ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- fichier d'invité sur Vercel Blob, l'optimiseur est désactivé
        <img src={src} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <span className="flex size-full items-center justify-center bg-ink-800">
          <Film className="size-8 text-ink-400" strokeWidth={1.25} aria-hidden="true" />
        </span>
      )}

      {isVideo && (
        <>
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center text-white"
          >
            <span className="flex size-11 items-center justify-center rounded-full border border-white/40 bg-[#070f0d]/60">
              <Play className="ml-0.5 size-5 fill-current" strokeWidth={1.5} />
            </span>
          </span>
          {item.duration > 0 && (
            <span
              data-numeric
              className="absolute right-1.5 bottom-1.5 rounded-sm bg-[#070f0d]/80 px-1.5 py-1 text-[0.6875rem] leading-none text-white"
            >
              {formatDuration(item.duration)}
            </span>
          )}
        </>
      )}
    </span>
  );
}
