"use client";

import Link from "next/link";

import DataTable from "@/components/common/DataTable";
import LotusGauge from "@/components/common/LotusGauge";
import EventMenu from "@/components/events/EventMenu";
import { StatusBadge } from "@/components/shell/primitives";
import { guestCounts, percentLabel } from "@/lib/events/summary";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";
import { recordedDay, shortDay } from "@/lib/invitation/dates";

/**
 * Les événements en lignes, pour comparer et retrouver vite : qui a créé
 * quoi, quand, et où en sont les réponses. Les ouvertures et les taux ne
 * s'affichent qu'avec le droit de voir les statistiques.
 */
export default function EventsTable({ events, currentUserId, can, onDelete }) {
  const { t, locale } = useTranslation();
  const l = (key) => t(`portal.events.list.${key}`);
  const showStats = can["stats.view"];

  const rows = events.map((event) => ({
    ...event,
    counts: guestCounts(event),
    href: `/dashboard/events/${event.id}`,
    day: shortDay(event.eventDate, locale) ?? l("date_not_set"),
    creatorName: event.creator.name || event.creator.email,
    isMine: event.creator.id === currentUserId,
  }));

  const status = (row) => (
    <StatusBadge status={row.status} label={t(`portal.events.edit.status_${row.status}`)} />
  );

  const columns = [
    {
      key: "event",
      label: l("col_event"),
      className: "max-w-80",
      cell: (row) => (
        <>
          <Link
            href={row.href}
            className="block truncate font-medium text-ink-50 transition-colors hover:text-flame"
          >
            {row.title}
          </Link>
          {row.location && (
            <span className="mt-0.5 block truncate text-xs text-ink-400">{row.location}</span>
          )}
        </>
      ),
    },
    {
      key: "date",
      label: l("col_date"),
      className: "whitespace-nowrap text-ink-300",
      cell: (row) => row.day,
    },
    { key: "status", label: l("col_status"), cell: status },
    {
      key: "created",
      label: l("col_created"),
      className: "max-w-44",
      cell: (row) => (
        <>
          <span className="block truncate text-ink-100" title={row.creator.email}>
            {row.creatorName}
            {row.isMine && <span className="text-ink-400"> ({l("you")})</span>}
          </span>
          <span className="mt-0.5 block text-xs whitespace-nowrap text-ink-400">
            {recordedDay(row.createdAt, locale)}
          </span>
        </>
      ),
    },
    {
      key: "guests",
      label: l("col_guests"),
      numeric: true,
      className: "text-ink-100",
      cell: (row) => row.counts.total,
    },
    showStats && {
      key: "opened",
      label: l("col_opened"),
      numeric: true,
      className: "text-ink-300",
      cell: (row) => row.counts.viewed,
    },
    {
      key: "coming",
      label: l("col_coming"),
      cell: ({ counts }) => (
        <span className="flex items-center gap-3">
          <LotusGauge value={counts.confirmed} total={counts.total} className="w-8" />
          <span className="whitespace-nowrap text-ink-50">
            {counts.confirmed}
            {showStats && counts.total > 0 && (
              <span className="text-ink-400">
                {" · "}
                {percentLabel(counts.confirmed, counts.total, t)}
              </span>
            )}
          </span>
        </span>
      ),
    },
    {
      key: "actions",
      label: l("col_actions"),
      quiet: true,
      numeric: true,
      className: "w-14",
      cell: (row) => <EventMenu event={row} can={can} onDelete={onDelete} />,
    },
  ].filter(Boolean);

  return (
    <div className="surface">
      <DataTable
        caption={l("title")}
        rows={rows}
        columns={columns}
        stacked={(row) => (
          <div className="flex gap-3">
            <div className="min-w-0 flex-1">
              {status(row)}
              <h2 className="mt-2 text-base wrap-break-word text-ink-50">
                <Link href={row.href} className="transition-colors hover:text-flame">
                  {row.title}
                </Link>
              </h2>
              <p className="mt-1 text-ink-300">
                {dotted([row.day, row.location])}
              </p>
              <p className="mt-1 text-ink-400">
                {t("portal.events.created_by")} {row.creatorName}
                {row.isMine && ` (${l("you")})`}
              </p>
              <p className="mt-3 text-ink-300">
                {dotted([
                  t("dashboard.coming_of")
                    .replace("{count}", String(row.counts.confirmed))
                    .replace("{total}", String(row.counts.total)),
                  showStats && `${l("col_opened")} ${row.counts.viewed}`,
                ])}
              </p>
            </div>
            <EventMenu event={row} can={can} onDelete={onDelete} className="-mt-1.5 -mr-1.5" />
          </div>
        )}
      />
    </div>
  );
}
