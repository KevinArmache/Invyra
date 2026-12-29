"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Plus } from "lucide-react";

import PaginationNav from "@/components/common/PaginationNav";
import DeleteEventDialog from "@/components/events/DeleteEventDialog";
import EventCard from "@/components/events/EventCard";
import EventsTable from "@/components/events/EventsTable";
import { previewEvent } from "@/components/events/preview-event";
import InvitationPreview from "@/components/invitation/InvitationPreview";
import PreviewDialog from "@/components/invitation/PreviewDialog";
import { EmptyState } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { eventsHref } from "@/lib/events/summary";
import { useTranslation } from "@/lib/i18n/Context";
import { SAMPLE_GUEST_QR } from "@/lib/invitation/sample-qr";

/**
 * Une page de la liste des événements, déjà filtrée par le serveur (voir
 * getEventsPage), en cartes ou en tableau. Ce composant ne garde que l'aperçu
 * ouvert et l'événement à supprimer.
 *
 * @param {object} props.list         recherche, état, affichage et page en cours
 * @param {boolean} props.isFiltered  des événements existent hors de ce filtre
 * @param {string} props.today        AAAA-MM-JJ (UTC), pour les comptes à rebours
 * @param {Record<string, boolean>} props.can  droits de la personne connectée
 */
export default function EventsBrowser({
  events,
  list,
  pageCount,
  isFiltered,
  today,
  currentUserId,
  can,
}) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  if (events.length === 0) {
    return (
      <div className="surface">
        {isFiltered ? (
          <EmptyState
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
            title={t("portal.events.list.no_events_yet")}
            description={
              can["event.create"] ? t("portal.events.list.create_first_event") : undefined
            }
            action={
              can["event.create"] && (
                <Button asChild>
                  <Link href="/dashboard/events/new">
                    <Plus aria-hidden="true" />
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
      {list.view === "table" ? (
        <EventsTable
          events={events}
          currentUserId={currentUserId}
          can={can}
          onDelete={setToDelete}
        />
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {events.map((event) => (
            <li key={event.id}>
              <EventCard
                event={event}
                today={today}
                can={can}
                onPreview={setPreview}
                onDelete={setToDelete}
              />
            </li>
          ))}
        </ul>
      )}

      <PaginationNav
        page={list.page}
        pageCount={pageCount}
        hrefFor={(page) => eventsHref({ ...list, page })}
      />

      <DeleteEventDialog event={toDelete} onClose={() => setToDelete(null)} />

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
            guestName={t("common.sample_guest")}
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
                        href={`/dashboard/events/${preview.id}/template`}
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
