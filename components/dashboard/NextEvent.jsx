import Link from "next/link";
import { ArrowRight } from "lucide-react";

import Countdown from "@/components/common/Countdown";
import GuestLotus, { guestsPerLight } from "@/components/common/GuestLotus";
import { RsvpFigures, rsvpSummary } from "@/components/common/Rsvp";
import { Button } from "@/components/ui/button";
import { guestCounts } from "@/lib/events/summary";
import { dotted } from "@/lib/i18n/typography";
import { eventMoment } from "@/lib/invitation/dates";
import { countdownTarget } from "@/lib/invitation/document";

/**
 * Le prochain événement et son lotus, la seule zone éclairée de l'accueil :
 * un point par invité, allumé s'il vient.
 *
 * @param {number} props.now  horodatage serveur (premier rendu du compte à rebours)
 */
export default function NextEvent({ event, now, t, locale }) {
  const counts = guestCounts(event);
  const perLight = guestsPerLight(counts.total);
  const place = dotted([eventMoment(event, locale), event.location]);

  return (
    <section
      aria-labelledby="next-event"
      className="surface lit grid gap-10 p-6 [--lit-x:26%] [--lit-y:44%] sm:p-9 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:items-center lg:gap-14 lg:p-12"
    >
      <figure>
        <GuestLotus
          counts={counts}
          total={counts.total}
          label={rsvpSummary(counts, t)}
          className="mx-auto block w-full max-w-md"
        />
        <figcaption className="mt-5 text-center text-xs text-ink-400">
          {counts.total === 0
            ? t("dashboard.lotus_empty")
            : perLight > 1
              ? t("dashboard.lotus_many").replace("{count}", String(perLight))
              : t("dashboard.lotus_one")}
        </figcaption>
      </figure>

      <div className="min-w-0">
        <p className="text-sm text-flame">{t("dashboard.next_event")}</p>
        <h2 id="next-event" className="display-3 mt-2 wrap-break-word text-ink-50">
          <Link
            href={`/dashboard/events/${event.id}`}
            className="transition-colors hover:text-flame"
          >
            {event.title}
          </Link>
        </h2>
        <p className="mt-3 text-ink-300">{place}</p>

        <Countdown target={countdownTarget(event)} now={now} className="mt-8 max-w-md" />

        <RsvpFigures counts={counts} t={t} className="mt-9 border-t border-ink-700 pt-7" />

        <Button asChild size="lg" className="mt-9">
          <Link href={`/dashboard/events/${event.id}`}>
            {t("dashboard.open_event")}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
