"use client";

import Link from "next/link";

import LotusGauge from "@/components/common/LotusGauge";
import { rsvpSummary } from "@/components/common/Rsvp";
import EventMenu from "@/components/events/EventMenu";
import { previewEvent } from "@/components/events/preview-event";
import TemplateThumbnail from "@/components/invitation/TemplateThumbnail";
import { StatusBadge } from "@/components/shell/primitives";
import { countdownLabel, daysUntil, guestCounts } from "@/lib/events/summary";
import { useTranslation } from "@/lib/i18n/Context";
import { shortDay } from "@/lib/invitation/dates";

/**
 * Un événement de la liste : son invitation, posée à côté de ses
 * informations, et son lotus. Toute la carte mène à la fiche ; le menu reste
 * au-dessus.
 */
export default function EventCard({ event, today, can, onPreview, onDelete }) {
  const { t, locale } = useTranslation();
  const counts = guestCounts(event);
  const countdown = countdownLabel(daysUntil(event.eventDate, today), t);

  return (
    <article className="group surface relative flex h-full flex-col transition-colors duration-200 hover:border-metal/70">
      <div className="flex flex-1 gap-5 p-4 sm:p-5">
        <div className="relative h-40 w-30 shrink-0 overflow-hidden rounded-sm bg-ink-900 shadow-elevation-2">
          {event.invitationTemplate ? (
            <TemplateThumbnail
              template={event.invitationTemplate}
              event={previewEvent(event)}
              guestName={t("common.sample_guest")}
              title={event.title}
            />
          ) : (
            <span className="flex h-full items-center justify-center border border-dashed border-ink-600 px-3 text-center text-xs leading-snug text-ink-400">
              {t("portal.events.list.no_template")}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-h-9 items-center justify-between gap-2">
            <StatusBadge
              status={event.status}
              label={t(`portal.events.edit.status_${event.status}`)}
            />
            <EventMenu
              event={event}
              can={can}
              onPreview={onPreview}
              onDelete={onDelete}
              className="relative z-10 -mr-2"
            />
          </div>

          <h2 className="mt-1 line-clamp-3 text-lg leading-snug wrap-break-word text-ink-50">
            <Link
              href={`/dashboard/events/${event.id}`}
              className="transition-colors before:absolute before:inset-0 group-hover:text-flame"
            >
              {event.title}
            </Link>
          </h2>
          <p className="mt-1.5 text-sm text-ink-300">
            {shortDay(event.eventDate, locale, { weekday: "short" }) ??
              t("portal.events.list.date_not_set")}
          </p>
          {event.location && (
            <p className="mt-0.5 line-clamp-2 text-sm text-ink-400">{event.location}</p>
          )}
          {countdown && <p className="mt-auto pt-2 text-sm text-ink-100">{countdown}</p>}
        </div>
      </div>

      <div className="flex items-center gap-3.5 border-t border-ink-700 px-4 py-3 sm:px-5">
        <LotusGauge
          value={counts.confirmed}
          total={counts.total}
          label={rsvpSummary(counts, t)}
          className="w-9"
        />
        <p className="min-w-0 flex-1 truncate text-sm text-ink-300">
          {counts.total === 0
            ? t("portal.events.list.no_guests")
            : t("dashboard.coming_of")
                .replace("{count}", String(counts.confirmed))
                .replace("{total}", String(counts.total))}
        </p>
        <p className="max-w-[45%] truncate text-xs text-ink-400">
          {t("portal.events.created_by")} {event.creator.name || event.creator.email}
        </p>
      </div>
    </article>
  );
}
