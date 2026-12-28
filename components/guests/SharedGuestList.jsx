"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  DoorOpen,
  HelpCircle,
  Lock,
  Search,
  Users,
  XCircle,
} from "lucide-react";

import BrandMark from "@/components/common/BrandMark";
import { Input } from "@/components/ui/input";
import { clockLabel, eventDayLabel } from "@/lib/invitation/dates";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Liste des invités ouverte par le lien de partage (/guest-list/<jeton>),
 * pour une personne sans compte : résumé des réponses, recherche par nom,
 * filtre par réponse. Lecture seule, sans coordonnées.
 *
 * La page se recharge toute seule chaque minute (router.refresh) : les
 * nouvelles inscriptions et réponses apparaissent sans perdre la recherche.
 */

const REFRESH_MS = 60_000;

const STATUS = {
  confirmed: {
    icon: CheckCircle2,
    className: "border-positive/30 bg-positive/10 text-positive",
    labelKey: "portal.events.details.guests.status.attending",
  },
  maybe: {
    icon: HelpCircle,
    className: "border-info/30 bg-info/10 text-info",
    labelKey: "portal.events.details.guests.status.maybe",
  },
  declined: {
    icon: XCircle,
    className: "border-negative/30 bg-negative/10 text-negative",
    labelKey: "portal.events.details.guests.status.declined",
  },
  pending: {
    icon: Clock,
    className: "border-border bg-secondary text-ink-300",
    labelKey: "portal.events.details.guests.status.pending",
  },
};

const FILTERS = ["all", "confirmed", "pending", "maybe", "declined"];

/** Recherche sans accents ni majuscules : « helene » trouve « Hélène ». */
function fold(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export default function SharedGuestList({ event, summary, guests }) {
  const { t, locale } = useTranslation();
  const g = (key) => t(`guest_list.${key}`);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [router]);

  const shown = useMemo(() => {
    const needle = fold(query.trim());
    return guests.filter(
      (guest) =>
        (filter === "all" || guest.status === filter) &&
        (!needle || fold(guest.name).includes(needle)),
    );
  }, [guests, query, filter]);

  const when = [eventDayLabel(event.eventDate, locale), event.time].filter(Boolean).join(" · ");
  const counts = { all: summary.total, ...summary };
  const people = (count) =>
    g(count > 1 ? "people_other" : "people_one").replace("{count}", String(count));

  const stats = [
    { key: "total", value: summary.total, max: summary.max, label: g("stats.guests") },
    { key: "confirmed", value: summary.confirmed, label: g("stats.confirmed") },
    { key: "expected", value: summary.expected, label: g("stats.expected") },
    { key: "arrived", value: summary.arrived, label: g("stats.arrived") },
  ];

  return (
    <main className="min-h-dvh bg-ink-900 pb-[calc(2.5rem+env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-20 border-b border-border/60 bg-ink-900/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 sm:px-6">
          <BrandMark showName={false} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-[0.62rem] text-gold/80">{g("eyebrow")}</p>
            <h1 className="truncate font-display text-lg leading-tight text-ink-50">
              {event.title}
            </h1>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 pt-5 sm:px-6 sm:pt-8">
        <section
          aria-labelledby="guest-list-summary"
          className="animate-rise rounded-2xl border border-border/60 bg-ink-850 p-5"
        >
          <h2 id="guest-list-summary" className="sr-only">
            {g("summary_title")}
          </h2>
          {(when || event.location) && (
            <p className="text-sm text-ink-300">
              {[when, event.location].filter(Boolean).join(" · ")}
            </p>
          )}
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.key} className="rounded-xl border border-border/60 bg-ink-900/60 px-4 py-3">
                <dt className="text-xs text-ink-400">{stat.label}</dt>
                <dd data-numeric className="mt-1 font-display text-2xl text-ink-50">
                  {stat.value}
                  {stat.max && (
                    <span className="mt-0.5 block font-sans text-xs text-gold">
                      {g("stats.max").replace("{max}", String(stat.max))}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="guest-list-title" className="mt-6">
          <h2 id="guest-list-title" className="sr-only">
            {g("list_title")}
          </h2>

          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(changeEvent) => setQuery(changeEvent.target.value)}
              placeholder={g("search_placeholder")}
              aria-label={g("search_placeholder")}
              className="h-11 pl-9"
            />
          </div>

          <div
            role="group"
            aria-label={g("filter_label")}
            className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {FILTERS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                  filter === key
                    ? "border-gold/50 bg-gold/15 text-gold"
                    : "border-border bg-secondary/40 text-ink-300 hover:text-foreground"
                }`}
              >
                {g(`filters.${key}`)}
                <span data-numeric className="text-ink-400">
                  {counts[key]}
                </span>
              </button>
            ))}
          </div>

          {shown.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-ink-400">
              {guests.length === 0 ? g("empty") : g("no_results")}
            </p>
          ) : (
            <ol className="mt-4 divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/60 bg-ink-850">
              {shown.map((guest) => {
                const status = STATUS[guest.status] ?? STATUS.pending;
                const Icon = status.icon;
                return (
                  <li key={guest.id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-50">{guest.name}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-400">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3" aria-hidden="true" />
                          {people(guest.people)}
                        </span>
                        {guest.arrivedAt && (
                          <span className="inline-flex items-center gap-1 text-positive">
                            <DoorOpen className="h-3 w-3" aria-hidden="true" />
                            {g("arrived_at").replace("{time}", clockLabel(guest.arrivedAt, locale))}
                          </span>
                        )}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs whitespace-nowrap ${status.className}`}
                    >
                      <Icon className="h-3 w-3" aria-hidden="true" />
                      {t(status.labelKey)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-ink-400">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold/70" aria-hidden="true" />
            {g("privacy")}
          </p>
        </section>
      </div>
    </main>
  );
}
