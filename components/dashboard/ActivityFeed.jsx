import Link from "next/link";
import { MailOpen } from "lucide-react";

import { RsvpMark } from "@/components/common/Rsvp";
import { Panel } from "@/components/shell/primitives";
import { relativeTime } from "@/lib/i18n/relative-time";

/**
 * Dernières ouvertures et réponses des invités, sur tous les événements
 * suivis (voir getRecentActivity). Chaque ligne porte un verbe : le repère ne
 * dit jamais seul ce qui s'est passé.
 */
export default function ActivityFeed({ t, locale, items, now }) {
  return (
    <Panel title={t("dashboard.activity.title")}>
      {items.length === 0 ? (
        <p className="px-5 py-8 text-sm leading-relaxed text-ink-300 sm:px-6">
          {t("dashboard.activity.empty")}
        </p>
      ) : (
        <ol className="divide-y divide-ink-700">
          {items.map((item) => (
            <li key={item.id} className="flex gap-4 px-5 py-3.5 sm:px-6">
              <span className="flex h-5 w-4 shrink-0 items-center justify-center">
                {item.type === "viewed" ? (
                  <MailOpen className="size-4 text-ink-400" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <RsvpMark answer={item.type} />
                )}
              </span>
              <div className="min-w-0 flex-1 text-sm">
                <p className="leading-snug text-ink-300">
                  <span className="font-medium text-ink-50">{item.guestName}</span>{" "}
                  {t(`dashboard.activity.${item.type}`)}
                </p>
                <p className="mt-1 flex min-w-0 gap-1.5 text-xs text-ink-400">
                  <Link
                    href={`/dashboard/events/${item.eventId}`}
                    className="truncate transition-colors hover:text-flame"
                  >
                    {item.eventTitle}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <time dateTime={new Date(item.at).toISOString()} className="shrink-0">
                    {relativeTime(item.at, now, locale, t)}
                  </time>
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
