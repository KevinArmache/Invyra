"use client";

import { useId, useMemo, useState } from "react";
import { Check, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { CONTACT_SOURCES } from "@/lib/email/campaign";
import { useTranslation } from "@/lib/i18n/Context";

/** Case à cocher aux couleurs du site ; la vraie reste là pour le clavier. */
function EventOption({ checked, onChange, children }) {
  return (
    <label className="relative flex cursor-pointer items-start gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-ink-800/50">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden="true"
        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border border-ink-400/60 text-transparent transition-colors peer-checked:border-gold peer-checked:bg-gold peer-checked:text-primary-foreground peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50"
      >
        <Check className="h-3 w-3" strokeWidth={3} />
      </span>
      {children}
    </label>
  );
}

/** Au-delà, une recherche aide à trouver un événement dans la liste. */
const SEARCH_FROM = 8;

/**
 * Origine des contacts à qui écrire : comment ils ont été obtenus, et de quels
 * événements ils viennent. Sans événement coché, tous comptent.
 *
 * @param {Array<{ key: string, title: string, eventDate: Date | null, deleted: boolean, counts: { all: number, link: number, host: number } }>} props.origins
 *   événements des contacts joignables (voir getContactOrigins)
 * @param {{ source: "link" | "host" | null, origins: string[] }} props.value
 * @param {(value: object) => void} props.onChange
 */
export default function ContactOriginPicker({ origins, value, onChange }) {
  const { t, locale } = useTranslation();
  const id = useId();
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle
      ? origins.filter((origin) => origin.title.toLowerCase().includes(needle))
      : origins;
  }, [origins, query]);

  if (origins.length === 0) {
    return <p className="text-xs text-ink-400">{t("portal.campaigns.contacts_none")}</p>;
  }

  // En UTC : les dates d'événement sont enregistrées à minuit UTC.
  function day(date) {
    return new Date(date).toLocaleDateString(locale === "fr" ? "fr-FR" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  function toggle(key) {
    onChange({
      ...value,
      origins: value.origins.includes(key)
        ? value.origins.filter((item) => item !== key)
        : [...value.origins, key],
    });
  }

  return (
    <div className="space-y-4 border-t border-border/60 pt-5">
      <div className="space-y-2">
        <p id={`${id}-source`} className="text-sm text-ink-100">
          {t("portal.campaigns.contacts_source")}
        </p>
        <div role="radiogroup" aria-labelledby={`${id}-source`} className="flex flex-wrap gap-2">
          {[null, ...CONTACT_SOURCES].map((source) => (
            <button
              key={source ?? "all"}
              type="button"
              role="radio"
              aria-checked={value.source === source}
              onClick={() => onChange({ ...value, source })}
              className={`rounded-full border px-3 py-1.5 text-xs transition-colors ${
                value.source === source
                  ? "border-gold bg-gold/10 text-ink-50"
                  : "border-border text-ink-300 hover:border-gold/40"
              }`}
            >
              {t(
                source
                  ? `portal.admin.contacts_source_${source}`
                  : "portal.campaigns.contacts_source_all",
              )}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="min-w-0 space-y-2">
        <legend className="text-sm text-ink-100">{t("portal.campaigns.contacts_events")}</legend>

        {origins.length > SEARCH_FROM && (
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("portal.campaigns.contacts_event_search")}
              aria-label={t("portal.campaigns.contacts_event_search")}
              className="pl-9"
            />
          </div>
        )}

        <div className="-mx-2.5 max-h-72 overflow-y-auto">
          {!query.trim() && (
            // Déjà tous : rien à décocher, on choisit un événement.
            <EventOption
              checked={value.origins.length === 0}
              onChange={() => onChange({ ...value, origins: [] })}
            >
              <span className="text-sm text-ink-100">
                {t("portal.campaigns.contacts_all_events")}
              </span>
            </EventOption>
          )}
          {shown.map((origin) => (
            <EventOption
              key={origin.key}
              checked={value.origins.includes(origin.key)}
              onChange={() => toggle(origin.key)}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm wrap-break-word text-ink-100">{origin.title}</span>
                <span className="block text-xs text-ink-400">
                  {[
                    origin.eventDate && day(origin.eventDate),
                    origin.deleted && t("portal.admin.contacts_event_deleted"),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span data-numeric className="shrink-0 text-xs leading-5 text-ink-400">
                {origin.counts[value.source ?? "all"]}
              </span>
            </EventOption>
          ))}
          {shown.length === 0 && (
            <p className="px-2.5 py-2 text-xs text-ink-400">{t("common.no_results")}</p>
          )}
        </div>
      </fieldset>
    </div>
  );
}
