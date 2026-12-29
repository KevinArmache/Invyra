"use client";

import { useEffect, useState } from "react";
import { Check, ChevronRight, Loader2 } from "lucide-react";

import { searchCheckInGuests } from "@/app/actions/checkin";
import { RsvpMark } from "@/components/common/Rsvp";
import SearchField from "@/components/common/SearchField";
import { Button } from "@/components/ui/button";
import { useTimeZone } from "@/hooks/useTimeZone";
import { answerLabel, answerOf } from "@/lib/guests/answers";
import { peopleLabel } from "@/lib/guests/people";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";
import { clockLabel } from "@/lib/invitation/dates";
import { refusalText } from "@/lib/refusal";

const DEBOUNCE = 250;
const MIN_LENGTH = 2;
const NO_ANSWER = "no_answer";

/**
 * Trouver un invité par son nom, ou par le code de son billet.
 *
 * Quand le serveur ne répond pas, l'écran le dit et propose de réessayer :
 * « Aucun invité trouvé » ferait refuser une personne invitée.
 *
 * @param {number} props.version  change quand une entrée vient d'être traitée :
 *   la recherche se relance
 * @param {(guest: object) => void} props.onSelect
 */
export default function SearchPanel({ token, version, disabled, onSelect }) {
  const { t } = useTranslation();
  const c = (key) => t(`checkin.${key}`);
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [found, setFound] = useState({ key: "", guests: [] });
  const needle = query.trim();
  const key = `${needle}#${version}#${attempt}`;
  const ready = needle.length >= MIN_LENGTH;
  const searching = ready && found.key !== key;
  // Les résultats précédents restent en vue pendant qu'on cherche les suivants.
  const guests = ready ? found.guests : [];

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const result = await searchCheckInGuests(token, needle).catch(() => ({ error: NO_ANSWER }));
      if (!cancelled) setFound({ guests: [], ...result, key });
    }, DEBOUNCE);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ready, needle, key, token]);

  const noAnswer = ready && !searching && found.error === NO_ANSWER;

  function note() {
    if (!ready) return c("search_hint");
    if (searching || guests.length > 0) return "";
    if (noAnswer) return t("common.error");
    return found.error ? refusalText(found, t) : c("search_empty");
  }

  return (
    <div>
      <div className="relative">
        <SearchField
          label={c("search_placeholder")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
          inputClassName="h-14 pr-11 text-base md:h-14 md:text-base"
        />
        {searching && (
          <Loader2
            className="absolute top-1/2 right-4 -mt-2 size-4 animate-spin text-ink-300"
            aria-hidden="true"
          />
        )}
      </div>

      <p role="status" className="mt-6 text-center text-pretty text-ink-300 empty:hidden">
        {note()}
      </p>
      {noAnswer && (
        <Button
          variant="outline"
          size="lg"
          className="mx-auto mt-4 flex"
          onClick={() => setAttempt(attempt + 1)}
        >
          {t("common.retry")}
        </Button>
      )}
      {guests.length > 0 && (
        <ul className="mt-4 divide-y divide-ink-700 border-y border-ink-700">
          {guests.map((guest) => (
            <li key={guest.id}>
              <GuestChoice guest={guest} disabled={disabled} onSelect={onSelect} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function GuestChoice({ guest, disabled, onSelect }) {
  const { t, locale } = useTranslation();
  const timeZone = useTimeZone();
  const c = (key) => t(`checkin.${key}`);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(guest)}
      className="flex min-h-17 w-full cursor-pointer items-center gap-3 py-3 text-left transition-colors hover:bg-ink-850 disabled:opacity-60"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-lg leading-snug font-medium wrap-break-word text-ink-50">
          {guest.name}
        </span>
        <span className="mt-1 flex items-center gap-2.5 text-sm text-ink-300">
          <RsvpMark answer={answerOf(guest)} className="ml-[3px]" />
          {dotted([answerLabel(guest.rsvpStatus, t), peopleLabel(guest.people, t)])}
        </span>
      </span>
      {guest.checkedInAt ? (
        <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-positive">
          <Check className="size-4" aria-hidden="true" />
          {t("common.arrived_at").replace("{time}", clockLabel(guest.checkedInAt, locale, timeZone))}
        </span>
      ) : (
        <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-flame">
          {c("let_in")}
          <ChevronRight className="size-4" aria-hidden="true" />
        </span>
      )}
    </button>
  );
}
