"use client";

import { useDeferredValue, useMemo, useState } from "react";

import Choices from "@/components/common/Choices";
import SearchField from "@/components/common/SearchField";
import DeleteGuestDialog from "@/components/events/detail/guests/DeleteGuestDialog";
import GuestDialog from "@/components/events/detail/guests/GuestDialog";
import GuestRow from "@/components/events/detail/guests/GuestRow";
import { Button } from "@/components/ui/button";
import { ANSWERS, answerOf } from "@/lib/guests/answers";
import { useTranslation } from "@/lib/i18n/Context";
import { plain } from "@/lib/search";

/** Lignes montrées d'abord, et à chaque « Afficher plus ». */
const STEP = 60;

/**
 * Les invités, avec recherche et filtre par réponse. Une seule fenêtre de
 * modification et une seule de suppression servent toute la liste.
 *
 * @param {boolean} props.showUnsent  propose le filtre « Pas encore envoyée »
 */
export default function GuestList({
  guests,
  counts,
  eventId,
  eventTitle,
  hasTemplate,
  showUnsent,
  can,
}) {
  const { t } = useTranslation();
  const g = (key) => t(`portal.events.details.guests.${key}`);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(STEP);
  const [edited, setEdited] = useState(null);
  const [deleted, setDeleted] = useState(null);

  const needle = plain(useDeferredValue(query)).trim();
  const found = useMemo(
    () =>
      guests.filter((guest) => {
        if (filter === "unsent" ? guest.invitationSentAt : filter !== "all" && answerOf(guest) !== filter) {
          return false;
        }
        // E-mail et téléphone peuvent manquer (invité inscrit par le lien).
        return (
          !needle ||
          [guest.name, guest.email, guest.phone].some((value) => plain(value).includes(needle))
        );
      }),
    [guests, filter, needle],
  );

  const unsent = showUnsent ? guests.filter((guest) => !guest.invitationSentAt).length : 0;
  const options = [
    { value: "all", label: t("common.all"), count: counts.total },
    ...ANSWERS.map((value) => ({
      value,
      label: t(`common.rsvp.${value}`),
      count: counts[value],
    })),
    ...(unsent > 0 ? [{ value: "unsent", label: g("unsent"), count: unsent }] : []),
  ];

  /** Un nouveau tri repart du début de la liste. */
  const restart = (change) => (value) => {
    change(value);
    setLimit(STEP);
  };

  return (
    <>
      <div className="grid gap-4 border-b border-ink-700 px-5 py-5 [--gutter:1.25rem] sm:px-6">
        <SearchField
          label={g("search")}
          value={query}
          onChange={(event) => restart(setQuery)(event.target.value)}
          className="max-w-md"
        />
        <Choices
          label={g("filter_label")}
          options={options}
          // Le filtre « Pas encore envoyée » disparaît avec le dernier envoi.
          value={options.some(({ value }) => value === filter) ? filter : "all"}
          onChange={restart(setFilter)}
          scroll
        />
      </div>

      {found.length === 0 ? (
        <p role="status" className="px-6 py-14 text-center text-ink-300">
          {t("common.no_results")}
        </p>
      ) : (
        <ul className="divide-y divide-ink-700">
          {found.slice(0, limit).map((guest) => (
            <GuestRow
              key={guest.id}
              guest={guest}
              eventId={eventId}
              eventTitle={eventTitle}
              hasTemplate={hasTemplate}
              can={can}
              onEdit={setEdited}
              onDelete={setDeleted}
            />
          ))}
        </ul>
      )}

      {found.length > limit && (
        <div className="border-t border-ink-700 p-5 text-center">
          <Button variant="outline" onClick={() => setLimit((value) => value + STEP)}>
            {g("show_more").replace("{count}", String(Math.min(STEP, found.length - limit)))}
          </Button>
        </div>
      )}

      <GuestDialog guest={edited} onClose={() => setEdited(null)} />
      <DeleteGuestDialog guest={deleted} onClose={() => setDeleted(null)} />
    </>
  );
}
