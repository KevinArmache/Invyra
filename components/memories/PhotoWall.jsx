"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { deleteMyPhoto } from "@/app/actions/memories";
import MediaThumb from "@/components/memories/MediaThumb";
import MediaViewer from "@/components/memories/MediaViewer";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { usePhotoUpload } from "@/hooks/usePhotoUpload";
import { useTranslation } from "@/lib/i18n/Context";
import { MAX_VIDEO_BYTES } from "@/lib/media/memories";
import { MAX_PHOTOS_PER_GUEST, MAX_VIDEOS_PER_GUEST } from "@/lib/site";

const VIDEO_MB = MAX_VIDEO_BYTES / (1024 * 1024);

/** Causes d'échec qui ont leur phrase (invite.memories.error_*). */
const FAILURES = ["type", "size", "video_size", "limit", "video_limit", "closed", "refused", "network"];

/** « IMG_1.jpg » ou « IMG_1.jpg et 2 autres ». */
function filesLabel(names, m) {
  if (names.length === 1) return names[0];
  return m("files_other")
    .replace("{name}", names[0])
    .replace("{count}", String(names.length - 1));
}

function failureText(code, names, m) {
  const key = FAILURES.includes(code) ? code : "server";
  return m(`error_${key}`)
    .replace("{files}", filesLabel(names, m))
    .replace("{count}", String(key === "video_limit" ? MAX_VIDEOS_PER_GUEST : MAX_PHOTOS_PER_GUEST))
    .replace("{size}", String(VIDEO_MB));
}

function addedText({ photo, video }, m) {
  const total = photo + video;
  const kind = video === 0 ? "photos" : photo === 0 ? "videos" : "media";
  if (kind === "media") return m("media_added").replace("{count}", String(total));
  return total > 1
    ? m(`${kind}_added_other`).replace("{count}", String(total))
    : m(`${kind}_added_one`);
}

/**
 * Mur des photos et vidéos de l'événement, vu par un invité : il ajoute les
 * siennes (plusieurs à la fois, voir usePhotoUpload), voit celles des autres et
 * les ouvre en grand.
 *
 * @param {number} props.initialCount       fichiers déjà partagés par cet invité
 * @param {number} props.initialVideoCount  dont vidéos
 */
export default function PhotoWall({
  token,
  eventId,
  initialPhotos,
  initialCount,
  initialVideoCount,
  enabled,
}) {
  const { t } = useTranslation();
  const m = (key) => t(`invite.memories.${key}`);
  const act = useAction();
  const [photos, setPhotos] = useState(initialPhotos);
  const [mine, setMine] = useState({ all: initialCount, videos: initialVideoCount });
  const [viewer, setViewer] = useState(null);
  const input = useRef(null);

  const count = (photo, step) =>
    setMine(({ all, videos }) => ({
      all: all + step,
      videos: videos + (photo.kind === "video" ? step : 0),
    }));

  const { progress, send } = usePhotoUpload({
    token,
    eventId,
    onAdded(photo) {
      setPhotos((current) => [photo, ...current]);
      count(photo, 1);
    },
  });
  const full = mine.all >= MAX_PHOTOS_PER_GUEST;

  async function handleFiles(files) {
    if (files.length === 0) return;
    const { added, failures } = await send(files, {
      photos: MAX_PHOTOS_PER_GUEST - mine.all,
      videos: MAX_VIDEOS_PER_GUEST - mine.videos,
    });
    if (added.photo + added.video > 0) toast.success(addedText(added, m));
    // Un seul message par cause, avec ses fichiers.
    for (const [code, names] of Object.entries(failures)) toast.error(failureText(code, names, m));
  }

  async function handleDelete(photo) {
    if (!(await act(() => deleteMyPhoto(token, photo.id)))) return false;
    setPhotos((current) => current.filter((item) => item.id !== photo.id));
    count(photo, -1);
    setViewer(null);
    toast.success(m("deleted"));
  }

  return (
    <section aria-labelledby="photos-title">
      <h2 id="photos-title" className="display-4 text-ink-50">
        {m("photos_title")}
      </h2>

      {enabled ? (
        <div className="mt-5 grid gap-3">
          <input
            ref={input}
            type="file"
            accept="image/*,video/*"
            multiple
            hidden
            onChange={(event) => {
              handleFiles(Array.from(event.target.files));
              event.target.value = "";
            }}
          />
          {progress ? (
            <UploadProgress progress={progress} m={m} />
          ) : (
            <Button
              type="button"
              size="lg"
              disabled={full}
              onClick={() => input.current.click()}
              className="sm:justify-self-start"
            >
              <ImagePlus aria-hidden="true" />
              {m("photos_add")}
            </Button>
          )}
          <p className="text-sm leading-relaxed text-pretty text-ink-300">
            {m(full ? "photos_limit" : "photos_hint")
              .replace("{count}", String(MAX_PHOTOS_PER_GUEST))
              .replace("{videos}", String(MAX_VIDEOS_PER_GUEST))
              .replace("{size}", String(VIDEO_MB))}
          </p>
        </div>
      ) : (
        <p className="mt-4 leading-relaxed text-ink-300">{m("photos_disabled")}</p>
      )}

      {photos.length > 0 ? (
        <ul className="mt-6 grid grid-cols-2 gap-1.5 sm:grid-cols-3 xl:grid-cols-4">
          {photos.map((photo, index) => (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => setViewer(index)}
                aria-label={mediaLabel(photo, m)}
                className="group block aspect-square w-full cursor-pointer overflow-hidden rounded-sm bg-ink-800"
              >
                <MediaThumb
                  item={photo}
                  className="brightness-90 transition-[filter] duration-200 group-hover:brightness-110 group-focus-visible:brightness-110"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        enabled && <p className="mt-6 leading-relaxed text-ink-300">{m("photos_empty")}</p>
      )}

      <MediaViewer
        items={photos}
        index={viewer}
        label={(photo) => mediaLabel(photo, m)}
        onIndexChange={setViewer}
        onDelete={handleDelete}
      />
    </section>
  );
}

/** « Photo de Joël », « Votre vidéo » : le nom d'un souvenir. */
function mediaLabel(item, m) {
  const kind = item.kind === "video" ? "video" : "photo";
  return item.mine ? m(`my_${kind}`) : m(`${kind}_by`).replace("{name}", item.name);
}

/** À la place du bouton : fichier en cours, pourcentage, filet qui avance. */
function UploadProgress({ progress, m }) {
  const { done, total, percent } = progress;
  const current = Math.min(done + 1, total);
  const share = (done + (percent ?? 0) / 100) / total;

  return (
    <div className="flex h-13 flex-col justify-center gap-2.5">
      <p className="flex items-center gap-2.5 text-sm font-medium text-ink-50">
        <Loader2 className="size-4 animate-spin text-flame" aria-hidden="true" />
        <span data-numeric aria-live="polite">
          {m("photos_uploading").replace("{done}", String(current)).replace("{total}", String(total))}
        </span>
      </p>
      <div className="h-0.5 bg-ink-700">
        <div
          className="h-full origin-left bg-flame transition-transform duration-300"
          style={{ transform: `scaleX(${Math.max(0.03, share)})` }}
        />
      </div>
    </div>
  );
}
