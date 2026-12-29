"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

import BrandMark from "@/components/common/BrandMark";
import Choices from "@/components/common/Choices";
import GuestLotus from "@/components/common/GuestLotus";
import { RsvpFigures, RsvpMark, rsvpSummary } from "@/components/common/Rsvp";
import SearchField from "@/components/common/SearchField";
import { useTimeZone } from "@/hooks/useTimeZone";
import { ANSWERS } from "@/lib/guests/answers";
import { peopleLabel } from "@/lib/guests/people";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";
import { clockLabel, eventMoment } from "@/lib/invitation/dates";
import { plain } from "@/lib/search";

const REFRESH_MS = 60_000;

/**
 * Liste des invités ouverte par le lien de partage (/guest-list/<jeton>),
 * pour une personne sans compte : résumé des réponses, recherche par nom,
 * filtre par réponse. Lecture seule, sans coordonnées.
 *
 * La page se rafraîchit toute seule chaque minute : les nouvelles inscriptions
 * et réponses apparaissent sans perdre la recherche.
 */
export default function SharedGuestList({ event, summary, guests }) {
  const { t, locale } = useTranslation();
  const g = (key) => t(`guest_list.${key}`);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  // Sans réseau, router.refresh() remplacerait la liste par l'écran d'erreur du
  // navigateur : on vérifie d'abord que le site répond.
  useEffect(() => {
    const timer = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      const reachable = await fetch("/favicon.ico", { method: "HEAD", cache: "no-store" }).then(
        (response) => response.ok,
        () => false,
      );
      if (reachable) router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [router]);

  const needle = plain(useDeferredValue(query)).trim();
  const shown = useMemo(
    () =>
      guests.filter(
        (guest) =>
          (filter === "all" || guest.answer === filter) &&
          (!needle || plain(guest.name).includes(needle)),
      ),
    [guests, needle, filter],
  );

  const when = eventMoment(event, locale);
  const options = [
    { value: "all", label: t("common.all"), count: summary.total },
    ...ANSWERS.map((value) => ({
      value,
      label: t(`common.rsvp.${value}`),
      count: summary[value],
    })),
  ];

  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-5 pb-[calc(3rem+env(safe-area-inset-bottom))] sm:px-8">
      <header className="flex h-16 items-center justify-between gap-4">
        <BrandMark href="/" size="sm" />
        <p className="text-sm text-ink-400">{g("eyebrow")}</p>
      </header>

      <main id="main">
        <section
          aria-labelledby="page-title"
          className="grid items-center gap-10 pt-6 pb-10 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16"
        >
          <div className="min-w-0">
            <h1 id="page-title" className="display-3 wrap-break-word text-ink-50">
              {event.title}
            </h1>
            {(when || event.location) && (
              <p className="mt-3 leading-relaxed wrap-break-word text-ink-300">
                {dotted([when, event.location])}
              </p>
            )}
            <RsvpFigures counts={summary} t={t} className="mt-9" />
            <p className="mt-7 border-t border-ink-700 pt-5 text-sm leading-relaxed text-ink-300">
              {dotted([
                g("expected").replace("{count}", String(summary.expected)),
                g("arrived").replace("{count}", String(summary.arrived)),
                summary.max && g("max").replace("{max}", String(summary.max)),
              ])}
            </p>
          </div>
          <GuestLotus
            counts={summary}
            total={summary.total}
            label={rsvpSummary(summary, t)}
            className="mx-auto w-full max-w-72 max-lg:hidden lg:max-w-none"
          />
        </section>

        <section aria-label={g("eyebrow")}>
          <div className="sticky top-0 z-10 -mx-5 grid gap-3 border-b border-ink-700 bg-ink-900 px-5 py-4 [--gutter:1.25rem] sm:-mx-8 sm:px-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-center lg:gap-6">
            <SearchField
              label={g("search_placeholder")}
              value={query}
              onChange={(changeEvent) => setQuery(changeEvent.target.value)}
            />
            <Choices
              label={g("filter_label")}
              options={options}
              value={filter}
              onChange={setFilter}
              scroll
            />
          </div>

          {shown.length === 0 ? (
            <p role="status" className="py-16 text-center text-ink-300">
              {g(guests.length === 0 ? "empty" : "no_results")}
            </p>
          ) : (
            <ol className="lg:columns-2 lg:gap-16">
              {shown.map((guest) => (
                <GuestLine key={guest.id} guest={guest} />
              ))}
            </ol>
          )}
          <p className="mt-8 max-w-2xl text-sm leading-relaxed text-pretty text-ink-400">
            {g("privacy")}
          </p>
        </section>
      </main>
    </div>
  );
}

function GuestLine({ guest }) {
  const { t, locale } = useTranslation();
  const timeZone = useTimeZone();

  return (
    <li className="flex break-inside-avoid items-baseline gap-3.5 border-b border-ink-700 py-3.5">
      <RsvpMark answer={guest.answer} className="ml-[3px]" />
      <span className="min-w-0 flex-1 wrap-break-word">
        <span className="font-medium text-ink-50">{guest.name}</span>
        {guest.people > 1 && (
          <span data-numeric className="ml-2.5 text-sm text-ink-300">
            {peopleLabel(guest.people, t)}
          </span>
        )}
      </span>
      {guest.arrivedAt ? (
        <span className="flex shrink-0 items-center gap-1.5 text-sm text-positive">
          <Check className="size-3.5" aria-hidden="true" />
          {t("common.arrived_at").replace("{time}", clockLabel(guest.arrivedAt, locale, timeZone))}
        </span>
      ) : (
        <span className="shrink-0 text-sm text-ink-300">{t(`common.answer.${guest.answer}`)}</span>
      )}
    </li>
  );
}
