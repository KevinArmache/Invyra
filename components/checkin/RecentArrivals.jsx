"use client";

import { useTimeZone } from "@/hooks/useTimeZone";
import { peopleLabel } from "@/lib/guests/people";
import { useTranslation } from "@/lib/i18n/Context";
import { clockLabel } from "@/lib/invitation/dates";

/** Les dernières entrées, sur tous les téléphones de l'équipe. */
export default function RecentArrivals({ guests, summary }) {
  const { t, locale } = useTranslation();
  const timeZone = useTimeZone();

  return (
    <section className="mt-9" aria-labelledby="checkin-recent">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ink-700 pb-3">
        <h2 id="checkin-recent" className="text-ink-50">
          {t("checkin.recent")}
        </h2>
        <p data-numeric className="text-sm text-ink-300">
          {t("checkin.guests_counter")
            .replace("{arrived}", String(summary.arrivedGuests))
            .replace("{confirmed}", String(summary.confirmedGuests))}
        </p>
      </div>
      {guests.length === 0 ? (
        <p className="mt-4 text-ink-300">{t("checkin.recent_empty")}</p>
      ) : (
        <ul className="divide-y divide-ink-700">
          {guests.map((guest) => (
            <li key={guest.id} className="flex items-baseline justify-between gap-4 py-3">
              <span className="min-w-0 truncate text-ink-50">{guest.name}</span>
              <span data-numeric className="shrink-0 text-sm text-ink-300">
                {peopleLabel(guest.checkedInCount ?? guest.people, t)} ·{" "}
                {clockLabel(guest.checkedInAt, locale, timeZone)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
