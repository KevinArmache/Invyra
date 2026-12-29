"use client";

import { useState } from "react";
import { Loader2, ScanLine } from "lucide-react";
import { toast } from "sonner";

import { regenerateCheckInLink } from "@/app/actions/checkin";
import ShareLink from "@/components/common/ShareLink";
import { EmptyState, Panel } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useTimeZone } from "@/hooks/useTimeZone";
import { countAnswers } from "@/lib/guests/answers";
import { enteredPeople, headcount, peopleLabel } from "@/lib/guests/people";
import { useTranslation } from "@/lib/i18n/Context";
import { clockLabel } from "@/lib/invitation/dates";

/** Arrivées montrées d'abord : les dernières, celles que l'on cherche. */
const STEP = 40;

/**
 * Onglet « Jour J » : combien de personnes sont dans la salle, le lien secret
 * de l'équipe d'accueil (voir app/actions/checkin.js) et les arrivées.
 *
 * @param {{ url: string | null }} props.checkIn  le lien, s'il a été créé
 * @param {boolean} props.canManage  droit de créer et de partager le lien ;
 *   sans lui, seules les arrivées s'affichent
 */
export default function TabCheckIn({ eventId, eventTitle, guests, checkIn, canManage }) {
  const { t, locale } = useTranslation();
  const timeZone = useTimeZone();
  const k = (key) => t(`portal.events.details.checkin.${key}`);
  const act = useAction();
  const [url, setUrl] = useState(checkIn.url);
  const [creating, setCreating] = useState(false);
  const [limit, setLimit] = useState(STEP);

  const { expected, entered } = headcount(guests);
  const arrivals = guests
    .filter((guest) => guest.checkedInAt)
    .sort((a, b) => new Date(b.checkedInAt) - new Date(a.checkedInAt));

  async function createLink() {
    setCreating(true);
    const result = await act(() => regenerateCheckInLink(eventId));
    setCreating(false);
    if (!result) return;
    setUrl(result.url);
    toast.success(k("regenerated"));
  }

  return (
    <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
      <div className="grid gap-7">
        <section aria-labelledby="checkin-inside" className="surface lit p-6 sm:p-9">
          <h2 id="checkin-inside" className="text-base text-ink-50">
            {k("inside")}
          </h2>
          <p className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <span className="numeral text-8xl text-ink-50">{entered}</span>
            <span className="text-ink-300">
              {k("of_expected").replace("{count}", String(expected))}
            </span>
          </p>
          <div
            role="meter"
            aria-label={k("inside")}
            aria-valuemin={0}
            aria-valuemax={Math.max(expected, entered, 1)}
            aria-valuenow={entered}
            className="mt-6 h-1 bg-ink-700"
          >
            <div
              className="animate-grow-x h-full bg-flame"
              style={{ width: `${expected ? Math.min(100, (entered / expected) * 100) : 0}%` }}
            />
          </div>
          <p className="mt-4 text-sm text-ink-400">
            {k("arrived_guests")
              .replace("{count}", String(arrivals.length))
              .replace("{total}", String(countAnswers(guests).confirmed))}
          </p>
        </section>

        {canManage && (
          <Panel title={k("link_title")} description={k("link_desc")}>
            <div className="p-5 sm:p-6">
              {url ? (
                <ShareLink
                  url={url}
                  label={k("link_title")}
                  whatsappText={k("whatsapp_message")
                    .replace("{title}", eventTitle)
                    .replace("{url}", url)}
                  regenerate={{
                    title: k("regenerate_title"),
                    description: k("regenerate_desc"),
                    onConfirm: createLink,
                  }}
                />
              ) : (
                <Button onClick={createLink} disabled={creating}>
                  {creating ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <ScanLine aria-hidden="true" />
                  )}
                  {k("create")}
                </Button>
              )}
            </div>
          </Panel>
        )}
      </div>

      <Panel title={k("arrivals")}>
        {arrivals.length === 0 ? (
          <EmptyState title={k("arrivals_empty")} description={k("arrivals_hint")} />
        ) : (
          <>
            <ol className="divide-y divide-ink-700">
              {arrivals.slice(0, limit).map((guest) => (
                <li key={guest.id} className="flex items-baseline gap-4 px-5 py-3.5 sm:px-6">
                  <span data-numeric className="w-16 shrink-0 text-sm text-ink-400">
                    {clockLabel(guest.checkedInAt, locale, timeZone)}
                  </span>
                  <span className="min-w-0 flex-1 wrap-break-word text-ink-50">{guest.name}</span>
                  <span data-numeric className="shrink-0 text-sm text-ink-300">
                    {peopleLabel(enteredPeople(guest), t)}
                  </span>
                </li>
              ))}
            </ol>
            {arrivals.length > limit && (
              <div className="border-t border-ink-700 p-5 text-center">
                <Button variant="outline" onClick={() => setLimit((value) => value + STEP)}>
                  {t("portal.events.details.guests.show_more").replace(
                    "{count}",
                    String(Math.min(STEP, arrivals.length - limit)),
                  )}
                </Button>
              </div>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}
