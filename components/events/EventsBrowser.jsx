"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Eye,
  LayoutTemplate,
  MapPin,
  Pencil,
  Plus,
  Search,
  UserRound,
  Users,
} from "lucide-react";

import PaginationNav from "@/components/common/PaginationNav";
import { Button } from "@/components/ui/button";
import {
  EmptyState,
  MiniRsvpBar,
  StatusBadge,
} from "@/components/shell/primitives";
import InvitationPreview from "@/components/invitation/InvitationPreview";
import PreviewDialog from "@/components/invitation/PreviewDialog";
import TemplateThumbnail from "@/components/invitation/TemplateThumbnail";
import DeleteEventDialog from "@/components/events/DeleteEventDialog";
import { SAMPLE_GUEST_QR } from "@/lib/invitation/sample-qr";
import { useTranslation } from "@/lib/i18n/Context";

const DAY = 86_400_000;

/** Adresse d'une page de la liste, recherche comprise. */
function eventsHref(query, page) {
  const search = new URLSearchParams();
  if (query) search.set("q", query);
  if (page > 1) search.set("page", String(page));
  const suffix = search.toString();
  return `/dashboard/events${suffix ? `?${suffix}` : ""}`;
}

function formatDate(date, locale, fallback) {
  if (!date) return fallback;
  return new Date(date).toLocaleDateString(
    locale === "fr" ? "fr-FR" : "en-US",
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    },
  );
}

/**
 * Jours entre aujourd'hui et la date de l'événement, en jours civils UTC
 * (les dates sont enregistrées ainsi). `today` vient du serveur : le rendu
 * serveur et l'hydratation tombent d'accord.
 */
function daysUntil(eventDate, today) {
  if (!eventDate) return null;
  const day = Date.parse(`${new Date(eventDate).toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.round((day - Date.parse(`${today}T00:00:00Z`)) / DAY);
}

/** Événement sous la forme attendue par les aperçus d'invitation. */
function previewEvent(event) {
  return {
    title: event.title,
    eventDate: event.eventDate,
    location: event.location,
    time: event.time,
    dressCode: event.dressCode,
    contactPhone: event.contactPhone,
    customMessage: event.customMessage,
  };
}

/**
 * Une page de la liste des événements, déjà filtrée par le serveur (voir
 * getEventsPage). Ce composant ne garde que l'aperçu ouvert.
 *
 * @param {Array<object>} props.events
 * @param {string} props.query  recherche en cours, gardée d'une page à l'autre
 * @param {string} props.today  AAAA-MM-JJ (UTC), pour les comptes à rebours
 * @param {Record<string, boolean>} props.can  droits de la personne connectée
 */
export default function EventsBrowser({ events, query, page, pageCount, today, can }) {
  const { t, locale } = useTranslation();
  const [preview, setPreview] = useState(null);

  function countdownLabel(days) {
    if (days == null) return null;
    if (days < 0) return t("common.countdown.past");
    if (days === 0) return t("common.countdown.today");
    if (days === 1) return t("common.countdown.tomorrow");
    return t("common.countdown.in_days").replace("{n}", String(days));
  }

  if (events.length === 0) {
    return (
      <div className="surface animate-rise rounded-xl" style={{ "--rise-delay": "150ms" }}>
        {query ? (
          <EmptyState
            icon={Search}
            title={t("portal.events.list.no_events_found")}
            description={t("portal.events.list.try_different_search")}
            action={
              <Button asChild variant="outline">
                <Link href="/dashboard/events">{t("portal.events.list.show_all")}</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Calendar}
            title={t("portal.events.list.no_events_yet")}
            description={
              can["event.create"] ? t("portal.events.list.create_first_event") : undefined
            }
            action={
              can["event.create"] && (
                <Button asChild>
                  <Link href="/dashboard/events/new">
                    <Plus size={18} />
                    {t("portal.events.list.create_btn")}
                  </Link>
                </Button>
              )
            }
          />
        )}
      </div>
    );
  }

  return (
    <>
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {events.map((event, index) => {
          const guests = Number(event.guest_count) || 0;
          const confirmed = Number(event.confirmed_count) || 0;
          const declined = Number(event.declined_count) || 0;
          const maybe = Number(event.maybe_count) || 0;
          const days = daysUntil(event.eventDate, today);
          const countdown = countdownLabel(days);
          // Libellé puis nombre : pas d'accord singulier/pluriel à gérer.
          const rsvpSummary = [
            `${t("portal.analytics.confirmed")} ${confirmed}`,
            `${t("portal.analytics.declined")} ${declined}`,
            `${t("portal.events.details.guests.status.maybe")} ${maybe}`,
          ].join(" · ");

          return (
            <li
              key={event.id}
              data-reveal
              style={{ "--i": index % 3 }}
            >
              <article className="group tilt spotlight surface-interactive relative flex h-full flex-col overflow-hidden rounded-xl">
                {/* Vignette de l'invitation, ou l'appel à choisir un modèle. */}
                <div className="relative h-40 overflow-hidden border-b border-border/60 bg-ink-900">
                  {event.invitationTemplate ? (
                    <div className="absolute inset-0 transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]">
                      <TemplateThumbnail
                        template={event.invitationTemplate}
                        event={previewEvent(event)}
                        guestName={t("landing.hero.scene.guest")}
                        title={event.title}
                      />
                    </div>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-ink-400">
                      <span className="animate-float flex h-10 w-10 items-center justify-center rounded-full border border-gold/25 bg-gold/5">
                        <LayoutTemplate className="h-4 w-4 text-gold/80" strokeWidth={1.6} />
                      </span>
                      <span className="text-xs">{t("portal.events.list.no_template")}</span>
                    </div>
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-linear-to-t from-ink-850 via-transparent to-ink-900/40"
                  />
                  <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
                    <StatusBadge
                      status={event.status}
                      label={t(`portal.events.edit.status_${event.status}`)}
                    />
                    {countdown && (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs whitespace-nowrap backdrop-blur ${
                          days != null && days >= 0
                            ? "border-gold/35 bg-ink-900/70 text-gold"
                            : "border-border bg-ink-900/70 text-ink-400"
                        }`}
                      >
                        {countdown}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex-1 p-5">
                  <h3 className="text-lg leading-snug wrap-break-word text-ink-50">
                    <Link
                      href={`/dashboard/events/${event.id}`}
                      // Étend la zone cliquable à toute la carte, tout en
                      // laissant les boutons d'action au-dessus.
                      className="transition-colors before:absolute before:inset-0 hover:text-gold"
                    >
                      {event.title}
                    </Link>
                  </h3>

                  <dl className="mt-3 space-y-1.5 text-sm text-ink-400">
                    <div className="flex items-center gap-2">
                      <dt className="sr-only">{t("portal.events.details.meta.date")}</dt>
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <dd>
                        {formatDate(
                          event.eventDate,
                          locale,
                          t("portal.events.list.date_not_set"),
                        )}
                      </dd>
                    </div>
                    {event.location && (
                      <div className="flex items-center gap-2">
                        <dt className="sr-only">{t("portal.events.details.meta.location")}</dt>
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <dd className="truncate">{event.location}</dd>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <dt className="sr-only">{t("portal.events.created_by")}</dt>
                      <UserRound className="h-3.5 w-3.5 shrink-0" />
                      <dd className="truncate">
                        {event.creator.name || event.creator.email}
                      </dd>
                    </div>
                    <div className="flex items-center gap-2">
                      <dt className="sr-only">{t("portal.events.list.guests")}</dt>
                      <Users className="h-3.5 w-3.5 shrink-0" />
                      <dd>
                        <span data-numeric>{guests}</span>{" "}
                        {t("portal.events.list.guests")}
                      </dd>
                    </div>
                  </dl>

                  {guests > 0 && (
                    <div className="mt-4 space-y-2">
                      <MiniRsvpBar
                        counts={{ confirmed, declined, maybe }}
                        total={guests}
                        label={rsvpSummary}
                        delay={200 + (index % 3) * 100}
                      />
                      <p className="text-xs text-ink-400">{rsvpSummary}</p>
                    </div>
                  )}
                </div>

                {/* `relative z-10` garde ces boutons cliquables au-dessus du
                    pseudo-élément qui rend la carte entière cliquable. */}
                <div className="relative z-10 flex items-center gap-1 border-t border-border/60 px-3 py-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-ink-400 hover:text-ink-50"
                    onClick={() => setPreview(event)}
                    aria-label={t("portal.events.list.preview_btn")}
                    title={t("portal.events.list.preview_btn")}
                  >
                    <Eye size={16} />
                  </Button>
                  {can["event.edit"] && (
                    <Button
                      variant="ghost"
                      size="icon"
                      asChild
                      className="h-8 w-8 text-ink-400 hover:text-ink-50"
                    >
                      <Link
                        href={`/dashboard/events/${event.id}/edit`}
                        aria-label={t("portal.events.list.edit_btn")}
                        title={t("portal.events.list.edit_btn")}
                      >
                        <Pencil size={16} />
                      </Link>
                    </Button>
                  )}
                  {can["event.delete"] && (
                    <div className="ml-auto">
                      <DeleteEventDialog
                        eventId={event.id}
                        eventTitle={event.title}
                      />
                    </div>
                  )}
                </div>
              </article>
            </li>
          );
        })}
      </ul>

      <PaginationNav
        page={page}
        pageCount={pageCount}
        hrefFor={(value) => eventsHref(query, value)}
      />

      <PreviewDialog
        open={Boolean(preview)}
        onOpenChange={(open) => !open && setPreview(null)}
        title={preview?.title ?? t("portal.events.list.preview_btn")}
        subtitle={t("portal.events.list.preview_btn")}
      >
        {preview?.invitationTemplate ? (
          <InvitationPreview
            template={preview.invitationTemplate}
            event={previewEvent(preview)}
            guestName={t("landing.hero.scene.guest")}
            guestQr={SAMPLE_GUEST_QR}
          />
        ) : (
          preview && (
            <div className="flex h-full items-center justify-center bg-ink-900">
              <EmptyState
                icon={Eye}
                title={t("portal.events.edit.no_preview")}
                action={
                  can["event.design"] && (
                    <Button asChild variant="outline">
                      <Link
                        href={`/dashboard/events/${preview?.id}/template`}
                        onClick={() => setPreview(null)}
                      >
                        {t("portal.events.edit.select_template")}
                      </Link>
                    </Button>
                  )
                }
              />
            </div>
          )
        )}
      </PreviewDialog>
    </>
  );
}
