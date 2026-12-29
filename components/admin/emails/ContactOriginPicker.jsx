"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import Choices from "@/components/common/Choices";
import Field from "@/components/common/Field";
import SearchField from "@/components/common/SearchField";
import { CONTACT_SOURCES } from "@/lib/email/campaign";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";
import { shortDay } from "@/lib/invitation/dates";

/** Une case à cocher sur toute la ligne ; la vraie reste là pour le clavier. */
function Option({ checked, onChange, label, details, count }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-ink-800/60 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-flame">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden="true"
        className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-[3px] border border-ink-400 text-transparent transition-colors peer-checked:border-flame peer-checked:bg-flame peer-checked:text-ink-900"
      >
        <Check className="size-3" strokeWidth={3.5} />
      </span>
      <span className="min-w-0 flex-1 text-sm">
        <span className="block leading-snug wrap-break-word text-ink-50">{label}</span>
        {details && <span className="mt-0.5 block text-xs text-ink-400">{details}</span>}
      </span>
      {count != null && (
        <span data-numeric className="shrink-0 text-sm text-ink-300">
          {count}
        </span>
      )}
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
  const c = (key) => t(`portal.campaigns.contacts_${key}`);
  const [query, setQuery] = useState("");

  if (origins.length === 0) {
    return <p className="text-sm text-ink-400">{c("none")}</p>;
  }

  const needle = query.trim().toLowerCase();
  const shown = origins.filter(({ title }) => title.toLowerCase().includes(needle));

  function toggle(key) {
    const kept = value.origins.filter((item) => item !== key);
    onChange({
      ...value,
      origins: kept.length === value.origins.length ? [...kept, key] : kept,
    });
  }

  return (
    <>
      <Field label={c("source")}>
        <Choices
          label={c("source")}
          value={value.source ?? ""}
          onChange={(source) => onChange({ ...value, source: source || null })}
          options={[
            { value: "", label: c("source_all") },
            ...CONTACT_SOURCES.map((source) => ({
              value: source,
              label: t(`portal.admin.contacts_source_${source}`),
            })),
          ]}
        />
      </Field>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm leading-tight font-medium text-ink-100">
          {c("events")}
        </legend>
        {origins.length > SEARCH_FROM && (
          <SearchField
            label={c("event_search")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="mb-2.5"
          />
        )}
        <div className="max-h-80 divide-y divide-ink-700 overflow-y-auto rounded-md border border-ink-600">
          {!needle && (
            // Déjà tous : rien à décocher, on choisit un événement.
            <Option
              checked={value.origins.length === 0}
              onChange={() => onChange({ ...value, origins: [] })}
              label={c("all_events")}
            />
          )}
          {shown.map((origin) => (
            <Option
              key={origin.key}
              checked={value.origins.includes(origin.key)}
              onChange={() => toggle(origin.key)}
              label={origin.title}
              details={dotted([
                shortDay(origin.eventDate, locale),
                origin.deleted && t("portal.admin.contacts_event_deleted"),
              ])}
              count={origin.counts[value.source ?? "all"]}
            />
          ))}
          {shown.length === 0 && (
            <p className="px-4 py-3 text-sm text-ink-400">{t("common.no_results")}</p>
          )}
        </div>
      </fieldset>
    </>
  );
}
