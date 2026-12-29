"use client";

import { useState } from "react";
import Link from "next/link";
import { UserPlus, X } from "lucide-react";

import AddGuests from "@/components/events/detail/guests/AddGuests";
import ExportGuests from "@/components/events/detail/guests/ExportGuests";
import GuestList from "@/components/events/detail/guests/GuestList";
import SendInvitations from "@/components/events/detail/guests/SendInvitations";
import ShareGuestList from "@/components/events/detail/guests/ShareGuestList";
import SingleLink from "@/components/events/detail/guests/SingleLink";
import StartGuests from "@/components/events/detail/guests/StartGuests";
import { useGuestLink } from "@/components/events/detail/guests/useGuestLink";
import { EmptyState, Panel } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { countAnswers } from "@/lib/guests/answers";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Les invités d'un événement. Il en vient de deux façons, qui ne se combinent
 * pas (règle appliquée par addGuest et par app/actions/public-link.js) :
 *
 *   liste       l'équipe saisit ou importe les noms, puis envoie à chacun
 *   lien unique l'hôte partage une adresse, chacun s'y inscrit
 *
 * Tant qu'il n'y a personne, l'onglet demande laquelle.
 *
 * @param {object} props.publicLink  voir getPublicLink
 * @param {boolean} props.hasTemplate  sans modèle, l'envoi mènerait à une page
 *   vide
 * @param {Record<string, boolean>} props.can  droits de la personne connectée
 */
export default function TabGuests({
  guests,
  eventId,
  eventTitle,
  publicLink,
  hasTemplate = false,
  can,
}) {
  const { t } = useTranslation();
  const g = (key) => t(`portal.events.details.guests.${key}`);
  const guestLink = useGuestLink(publicLink);
  const [choice, setChoice] = useState(null);
  const [isAdding, setIsAdding] = useState(false);

  const counts = countAnswers(guests);
  const joinedCount = guests.filter((guest) => guest.source === "link").length;
  const linkMode = guestLink.link.enabled || joinedCount > 0;
  const undecided = guests.length === 0 && !linkMode;

  if (undecided && !choice && can["guest.edit"] && can["guest.link"]) {
    return <StartGuests onChoose={setChoice} />;
  }

  const canAdd = !linkMode && can["guest.edit"] && choice !== "link";
  const showLink = can["guest.link"] && (linkMode || (undecided && !canAdd));
  const showForm = canAdd && (isAdding || undecided);
  // Même règle que sendPendingInvitations.
  const pending = guests.filter((guest) => guest.email && !guest.emailSentAt).length;

  return (
    <div className="grid gap-7">
      {showLink && (
        <SingleLink
          eventId={eventId}
          eventTitle={eventTitle}
          guestLink={guestLink}
          joinedCount={joinedCount}
          hasTemplate={hasTemplate}
          can={can}
          // Rien n'est encore ouvert : on peut revenir au choix de départ.
          onClose={undecided && can["guest.edit"] ? () => setChoice(null) : undefined}
        />
      )}

      {showForm && (
        <Panel
          title={g("add_title")}
          action={
            <Button
              size="icon-sm"
              variant="ghost"
              onClick={() => (undecided ? setChoice(null) : setIsAdding(false))}
              aria-label={t("common.close")}
            >
              <X aria-hidden="true" />
            </Button>
          }
        >
          <div className="max-w-2xl p-5 sm:p-6">
            <AddGuests eventId={eventId} />
          </div>
        </Panel>
      )}

      {guests.length > 0 ? (
        <Panel
          title={g("title")}
          action={
            <div className="flex flex-wrap items-center gap-2">
              {can["guest.export"] && <ExportGuests eventId={eventId} counts={counts} />}
              {can["guest.send"] && (
                <SendInvitations eventId={eventId} pending={pending} disabled={!hasTemplate} />
              )}
              {canAdd && !isAdding && (
                <Button size="sm" className="max-sm:order-first" onClick={() => setIsAdding(true)}>
                  <UserPlus aria-hidden="true" />
                  {g("add_btn")}
                </Button>
              )}
            </div>
          }
        >
          {!hasTemplate && can["guest.send"] && (
            <p className="border-b border-ink-700 px-5 py-3.5 text-sm text-caution sm:px-6">
              {g("bulk_needs_template")}{" "}
              {can["event.design"] && (
                <Link href={`/dashboard/events/${eventId}/template`} className="link">
                  {t("portal.events.edit.select_template")}
                </Link>
              )}
            </p>
          )}
          <GuestList
            guests={guests}
            counts={counts}
            eventId={eventId}
            eventTitle={eventTitle}
            hasTemplate={hasTemplate}
            showUnsent={!linkMode}
            can={can}
          />
        </Panel>
      ) : (
        !showForm && (
          <div className="surface">
            <EmptyState
              title={g("empty")}
              description={showLink ? g("empty_link") : undefined}
            />
          </div>
        )
      )}

      {can["guest.link"] && guests.length > 0 && (
        <ShareGuestList
          eventId={eventId}
          eventTitle={eventTitle}
          guests={guests}
          guestLink={guestLink}
          can={can}
        />
      )}
    </div>
  );
}
