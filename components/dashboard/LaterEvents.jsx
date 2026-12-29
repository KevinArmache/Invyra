import Link from "next/link";

import LotusGauge from "@/components/common/LotusGauge";
import { MoreLink, Panel } from "@/components/shell/primitives";
import { guestCounts } from "@/lib/events/summary";
import { dotted } from "@/lib/i18n/typography";
import { shortDay } from "@/lib/invitation/dates";

/**
 * Les événements qui suivent le prochain, dans l'ordre des dates. S'il n'y en
 * a pas, les derniers créés.
 */
export default function LaterEvents({ title, events, t, locale }) {
  return (
    <Panel
      title={title}
      action={<MoreLink href="/dashboard/events">{t("dashboard.view_all")}</MoreLink>}
    >
      <ul className="divide-y divide-ink-700">
        {events.map((event) => {
          const { total, confirmed } = guestCounts(event);
          const figures = t("dashboard.coming_of")
            .replace("{count}", String(confirmed))
            .replace("{total}", String(total));
          return (
            <li key={event.id}>
              <Link
                href={`/dashboard/events/${event.id}`}
                className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-ink-800 sm:gap-5 sm:px-6"
              >
                <LotusGauge value={confirmed} total={total} label={figures} className="w-12" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink-50 transition-colors group-hover:text-flame">
                    {event.title}
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-ink-400">
                    {dotted([shortDay(event.eventDate, locale) ?? t("portal.events.list.date_not_set"), event.location])}
                  </span>
                </span>
                <span aria-hidden="true" className="shrink-0 text-right text-sm text-ink-400">
                  <span className="numeral block text-2xl text-ink-50">{confirmed}</span>/ {total}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
