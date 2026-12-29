"use client";

import { useState } from "react";
import { ExternalLink, Eye, EyeOff, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  deleteMessage,
  deletePhoto,
  setMessageHidden,
  setPhotoHidden,
  updateMemoriesSettings,
} from "@/app/actions/memories";
import ConfirmButton from "@/components/common/ConfirmButton";
import SwitchRow from "@/components/common/SwitchRow";
import MediaThumb from "@/components/memories/MediaThumb";
import { EmptyState, Panel } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useTimeZone } from "@/hooks/useTimeZone";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";
import { momentLabel } from "@/lib/invitation/dates";

/** Masquer (réversible) ou supprimer un souvenir. */
function Moderation({ item, deleteTitle, onToggle, onDelete }) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.events.details.memories.${key}`);
  const toggleLabel = k(item.hidden ? "show" : "hide");

  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onToggle}
        aria-label={toggleLabel}
        title={toggleLabel}
      >
        {item.hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
      </Button>
      <ConfirmButton
        destructive
        title={deleteTitle}
        description={k("delete_desc")}
        confirmLabel={k("delete")}
        onConfirm={onDelete}
      >
        <Button
          variant="ghost"
          size="icon-sm"
          className="hover:text-destructive"
          aria-label={k("delete")}
          title={k("delete")}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </ConfirmButton>
    </>
  );
}

/**
 * Une liste de souvenirs, modérée sur place : la ligne change aussitôt, et
 * revient à son état si le serveur refuse.
 */
function useModeration(initial, { hide, remove }) {
  const { t } = useTranslation();
  const act = useAction();
  const [items, setItems] = useState(initial);

  async function toggle(item) {
    const swap = (hidden) =>
      setItems((list) => list.map((other) => (other.id === item.id ? { ...other, hidden } : other)));
    swap(!item.hidden);
    if (!(await act(() => hide(item.id, !item.hidden)))) swap(item.hidden);
  }

  async function erase(item) {
    if (!(await act(() => remove(item.id)))) return;
    setItems((list) => list.filter((other) => other.id !== item.id));
    toast.success(t("portal.events.details.memories.deleted"));
  }

  return [items, toggle, erase];
}

/**
 * Onglet « Souvenirs » : livre d'or, photos et vidéos partagés par les invités
 * (voir app/actions/memories.js). L'équipe ouvre ou ferme chaque espace,
 * masque ou supprime.
 *
 * @param {object} props.memories  résultat de getEventMemories
 * @param {boolean} props.canManage  droit d'ouvrir, masquer et supprimer ;
 *   sans lui, les souvenirs se consultent seulement
 */
export default function TabMemories({ eventId, memories, canManage }) {
  const { t, locale } = useTranslation();
  const timeZone = useTimeZone();
  const k = (key) => t(`portal.events.details.memories.${key}`);
  const act = useAction();
  const [settings, setSettings] = useState({
    guestbookEnabled: memories.guestbookEnabled,
    photosEnabled: memories.photosEnabled,
  });
  const [messages, toggleMessage, eraseMessage] = useModeration(memories.messages, {
    hide: setMessageHidden,
    remove: deleteMessage,
  });
  const [photos, togglePhoto, erasePhoto] = useModeration(memories.photos, {
    hide: setPhotoHidden,
    remove: deletePhoto,
  });

  async function changeSetting(key, value) {
    setSettings((current) => ({ ...current, [key]: value }));
    if (await act(() => updateMemoriesSettings(eventId, { [key]: value }))) {
      toast.success(k("settings_saved"));
    } else {
      setSettings((current) => ({ ...current, [key]: !value }));
    }
  }

  const dateOf = (value) => momentLabel(value, locale, timeZone);

  return (
    <div className="grid gap-7">
      <section aria-label={k("title")} className="surface">
        <div className="grid divide-y divide-ink-700 px-5 sm:grid-cols-2 sm:divide-x sm:divide-y-0 sm:px-0">
          {["guestbook", "photos"].map((space) => (
            <div key={space} className="py-4 sm:px-6">
              <SwitchRow
                label={k(`${space}_toggle`)}
                checked={settings[`${space}Enabled`]}
                onToggle={() => changeSetting(`${space}Enabled`, !settings[`${space}Enabled`])}
                disabled={!canManage}
              />
            </div>
          ))}
        </div>
        <p className="border-t border-ink-700 px-5 py-4 text-sm text-ink-400 sm:px-6">
          {k("guest_access")}
        </p>
      </section>

      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-start">
        <Panel title={`${k("guestbook")} (${messages.length})`}>
          {messages.length === 0 ? (
            <EmptyState title={k("messages_empty")} description={k("messages_hint")} />
          ) : (
            <ul className="divide-y divide-ink-700">
              {messages.map((message) => (
                <li key={message.id} className="flex gap-3 px-5 py-5 sm:px-6">
                  <div className={`min-w-0 flex-1 ${message.hidden ? "opacity-60" : ""}`}>
                    <p className="leading-relaxed wrap-break-word whitespace-pre-line text-ink-100">
                      {message.message}
                    </p>
                    <p className="mt-2.5 text-sm text-ink-400">
                      {dotted([message.name, dateOf(message.createdAt), message.hidden && k("hidden")])}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex shrink-0 items-start">
                      <Moderation
                        item={message}
                        deleteTitle={k("delete_message_confirm")}
                        onToggle={() => toggleMessage(message)}
                        onDelete={() => eraseMessage(message)}
                      />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={`${k("photos")} (${photos.length})`}>
          {photos.length === 0 ? (
            <EmptyState title={k("photos_empty")} description={k("photos_hint")} />
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 p-5 sm:grid-cols-3 sm:p-6">
              {photos.map((photo) => (
                <li key={photo.id} className="min-w-0">
                  <a
                    href={photo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${k("open_original")}, ${k("by").replace("{name}", photo.name)}`}
                    className="group block aspect-square overflow-hidden bg-ink-800"
                  >
                    <MediaThumb
                      item={photo}
                      className={`transition-transform duration-300 group-hover:scale-[1.03] ${
                        photo.hidden ? "opacity-35" : ""
                      }`}
                    />
                  </a>
                  <div className="mt-2 flex items-center gap-1">
                    <span className="min-w-0 flex-1 truncate text-sm text-ink-300">
                      {photo.hidden ? k("hidden") : photo.name}
                    </span>
                    {canManage ? (
                      <Moderation
                        item={photo}
                        deleteTitle={k(
                          photo.kind === "video" ? "delete_video_confirm" : "delete_photo_confirm",
                        )}
                        onToggle={() => togglePhoto(photo)}
                        onDelete={() => erasePhoto(photo)}
                      />
                    ) : (
                      <ExternalLink className="size-4 text-ink-500" aria-hidden="true" />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
