"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Palette, Pencil, Trash2 } from "lucide-react";

import Countdown from "@/components/common/Countdown";
import DeleteEventDialog from "@/components/events/DeleteEventDialog";
import TabCheckIn from "@/components/events/detail/TabCheckIn";
import TabMemories from "@/components/events/detail/TabMemories";
import TabOverview from "@/components/events/detail/TabOverview";
import TabStationery from "@/components/events/detail/stationery/TabStationery";
import TabGuests from "@/components/events/detail/guests/TabGuests";
import { previewEvent } from "@/components/events/preview-event";
import { BackLink, StatCard, StatGrid, StatusBadge } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLeaveAfterAction } from "@/hooks/useLeaveAfterAction";
import { percentLabel } from "@/lib/events/summary";
import { headcount } from "@/lib/guests/people";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";
import { eventDayLabel, timeLabel } from "@/lib/invitation/dates";
import { cleanItinerary } from "@/lib/itinerary";

const TABS = ["overview", "guests", "checkin", "memories", "stationery"];

/**
 * Le parcours d'une invitation, en quatre nombres. Avec le lien unique, rien
 * ne s'envoie : les personnes attendues prennent la place des envois.
 */
function journey({ guests, linkMode, maxGuests, t }) {
  const k = (key) => t(`portal.events.details.kpi.${key}`);
  const total = guests.length;
  const count = (test) => guests.filter(test).length;
  const share = (part) => percentLabel(part, total, t);

  const sent = count((guest) => guest.invitationSentAt);
  const opened = count((guest) => guest.invitationViewedAt);
  const answered = count((guest) => guest.rsvpStatus);
  const { expected } = headcount(guests);

  return [
    {
      key: "invited",
      value: total,
      hint:
        linkMode && maxGuests
          ? k("invited_max").replace("{max}", String(maxGuests))
          : undefined,
    },
    ...(linkMode ? [] : [{ key: "sent", value: sent, hint: share(sent) }]),
    { key: "opened", value: opened, hint: share(opened) },
    { key: "responded", value: answered, hint: share(answered) },
    ...(linkMode ? [{ key: "expected", value: expected }] : []),
  ].map((figure) => ({ ...figure, label: k(figure.key) }));
}

/**
 * Fiche d'un événement. L'onglet ouvert est dans l'adresse (`?tab=guests`) :
 * il se partage, et un lien « Ajouter les invités » mène au bon endroit.
 *
 * @param {object} [props.countdown]  `{ target, now }` calculés côté serveur,
 *   ou absent si l'événement n'a pas de date à venir
 * @param {object} [props.creator]  `{ name, email }` du compte qui a créé
 *   l'événement, quand ce n'est pas la personne qui le consulte
 * @param {{ url: string | null }} props.checkIn  lien de l'équipe d'accueil
 *   (voir getCheckInLink)
 * @param {object} props.publicLink  lien unique de l'invitation (voir
 *   getPublicLink)
 * @param {object} props.memories  livre d'or et photos (voir getEventMemories)
 * @param {Array} [props.stationery]  modèles papier proposés (onglet « Papier »)
 * @param {object} props.prices  les tarifs (lib/pricing/prices.js)
 * @param {Record<string, boolean>} props.can  droits de la personne connectée
 *   (voir lib/auth/permissions.js) : un bouton interdit n'est pas affiché
 */
export default function EventDetailView({
  event,
  guests,
  countdown,
  creator = null,
  checkIn,
  publicLink,
  memories,
  stationery = [],
  prices,
  can,
}) {
  const { t, locale } = useTranslation();
  const d = (key) => t(`portal.events.details.${key}`);
  const leaveTo = useLeaveAfterAction();
  const params = useSearchParams();
  const [isDeleting, setIsDeleting] = useState(false);

  const requested = params.get("tab");
  const tab = TABS.includes(requested) ? requested : "overview";

  /** Sans aller-retour au serveur : la fiche a déjà tout reçu. */
  function openTab(value) {
    window.history.replaceState(
      null,
      "",
      value === "overview" ? window.location.pathname : `?tab=${value}`,
    );
  }

  // Stable d'un rendu à l'autre : les aperçus papier ne se reconstruisent que
  // si l'événement change (la page relue par le serveur en donne un nouveau).
  const sampleEvent = useMemo(() => previewEvent(event), [event]);

  const linkMode =
    Boolean(publicLink?.enabled) || guests.some((guest) => guest.source === "link");
  const stops = cleanItinerary(event.itinerary).length;
  const place = event.location && dotted([
    event.location,
    stops > 1 && d("meta.stops").replace("{count}", String(stops)),
  ]);

  const meta = [
    { key: "date", value: eventDayLabel(event.eventDate, locale) },
    { key: "time", value: timeLabel(event.time, locale) },
    { key: "location", value: place },
    { key: "contact_phone", value: event.contactPhone },
  ].filter(({ value }) => value);

  const figures = journey({ guests, linkMode, maxGuests: publicLink?.maxGuests, t }).map(
    ({ key, ...figure }) => <StatCard key={key} {...figure} />,
  );

  return (
    <>
      <header className="mb-10">
        <BackLink href="/dashboard/events">{d("actions.back_to_events")}</BackLink>

        <div className="flex flex-col gap-7 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <StatusBadge
                status={event.status}
                label={t(`portal.events.edit.status_${event.status}`)}
              />
              {countdown && (
                <Countdown target={countdown.target} now={countdown.now} variant="compact" />
              )}
            </div>
            <h1 className="display-3 mt-3 wrap-break-word text-ink-50">{event.title}</h1>
            {creator && (
              <p className="mt-3 text-sm text-ink-400">
                {t("portal.events.created_by")}{" "}
                <span className="text-ink-300">
                  {dotted([creator.name, creator.email])}
                </span>
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            {/* L'invitation se modifie sur la copie propre à l'événement : le
                modèle d'origine n'est jamais touché. */}
            {can["event.design"] && (
              <Button asChild size="lg" className="max-sm:w-full">
                <Link href={`/dashboard/events/${event.id}/template`}>
                  <Palette aria-hidden="true" />
                  {d(
                    event.invitationTemplate
                      ? "actions.customize_invitation"
                      : "actions.choose_invitation",
                  )}
                </Link>
              </Button>
            )}
            {can["event.edit"] && (
              <Button variant="outline" size="lg" asChild className="max-sm:flex-1">
                <Link href={`/dashboard/events/${event.id}/edit`}>
                  <Pencil aria-hidden="true" />
                  {d("actions.edit")}
                </Link>
              </Button>
            )}
            {can["event.delete"] && (
              <Button
                variant="ghost"
                size="icon-lg"
                className="hover:text-destructive"
                onClick={() => setIsDeleting(true)}
                aria-label={t("portal.events.list.delete_btn")}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>

        {meta.length > 0 && (
          <dl className="mt-7 flex flex-wrap gap-x-10 gap-y-4">
            {meta.map(({ key, value }) => (
              <div key={key} className="max-w-md">
                <dt className="text-xs text-ink-400">{d(`meta.${key}`)}</dt>
                <dd className="mt-1 text-ink-100">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>

      {/* Sur téléphone, les nombres descendent dans le résumé : les onglets
          restent à portée de pouce. */}
      <StatGrid className="mb-10 max-sm:hidden">{figures}</StatGrid>

      <Tabs value={tab} onValueChange={openTab}>
        <TabsList aria-label={event.title}>
          {TABS.map((value) => (
            <TabsTrigger key={value} value={value}>
              {d(`tabs.${value}`)}
              {value === "guests" && (
                <span data-numeric className="text-ink-400">
                  {guests.length}
                </span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="pt-7">
          <StatGrid className="mb-7 sm:hidden">{figures}</StatGrid>
          <TabOverview
            event={event}
            guests={guests}
            sampleEvent={sampleEvent}
            publicLink={publicLink}
            can={can}
          />
        </TabsContent>
        <TabsContent value="guests" className="pt-7">
          <TabGuests
            guests={guests}
            eventId={event.id}
            eventTitle={event.title}
            publicLink={publicLink}
            hasTemplate={Boolean(event.invitationTemplate)}
            can={can}
          />
        </TabsContent>
        <TabsContent value="checkin" className="pt-7">
          <TabCheckIn
            eventId={event.id}
            eventTitle={event.title}
            guests={guests}
            checkIn={checkIn}
            canManage={can["checkin.manage"]}
          />
        </TabsContent>
        <TabsContent value="memories" className="pt-7">
          <TabMemories
            eventId={event.id}
            memories={memories}
            canManage={can["memories.manage"]}
          />
        </TabsContent>
        <TabsContent value="stationery" className="pt-7">
          <TabStationery
            eventId={event.id}
            event={sampleEvent}
            invitation={event.invitationTemplate}
            catalog={stationery}
            publicLink={publicLink}
            guestCount={guests.length}
            prices={prices}
            canDownloadFiles={can["stationery.files"]}
          />
        </TabsContent>
      </Tabs>

      <DeleteEventDialog
        event={isDeleting ? event : null}
        onClose={() => setIsDeleting(false)}
        onDeleted={() => leaveTo("/dashboard/events")}
      />
    </>
  );
}
