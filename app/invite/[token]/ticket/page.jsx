import Link from "next/link";
import { Check, Download, MailOpen } from "lucide-react";

import { getTicketByToken } from "@/app/actions/invitation";
import GuestPage from "@/components/invitation/GuestPage";
import TicketStub from "@/components/invitation/TicketStub";
import ClosedDoor from "@/components/site/ClosedDoor";
import Unavailable from "@/components/site/Unavailable";
import { Button } from "@/components/ui/button";
import { getTranslations } from "@/lib/i18n/server";
import { eventDayLabel, momentLabel, timeLabel } from "@/lib/invitation/dates";
import { linkReader, privateMetadata } from "@/lib/invitation/private-link";
import { directionsPath } from "@/lib/itinerary";
import { ticketQrSvg } from "@/lib/qr";
import { BUSINESS_TIME_ZONE } from "@/lib/site";
import { formatTicketCode } from "@/lib/tickets";

/**
 * Billet d'entrée d'un invité : le QR code à montrer à l'accueil, le même code
 * à lire ou à dicter, et les informations pratiques.
 *
 * Accessible avec le jeton de l'invitation, comme l'invitation elle-même. Ne
 * compte pas comme une ouverture de l'invitation.
 */

const readTicket = linkReader("ticket", getTicketByToken);

export async function generateMetadata({ params }) {
  const { token } = await params;
  const [{ found }, { t }] = await Promise.all([readTicket(token), getTranslations()]);
  const kind = t("invite.ticket.title");
  if (!found) return privateMetadata(null, { title: kind });

  return privateMetadata(found.event, {
    title: `${kind} · ${found.event.title}`,
    description: t("invite.ticket.meta_description").replace("{name}", found.guest.name),
  });
}

export default async function TicketPage({ params }) {
  const { token } = await params;
  const [{ found, failed }, { t, locale }] = await Promise.all([
    readTicket(token),
    getTranslations(),
  ]);
  if (failed) return <Unavailable />;
  if (!found) {
    return <ClosedDoor title={t("invite.invalid_title")} text={t("invite.invalid_desc")} />;
  }

  const { guest, event, space } = found;
  const k = (key) => t(`invite.ticket.${key}`);

  return (
    <GuestPage
      token={token}
      space={space}
      current="ticket"
      scene="arrival"
      title={event.title}
      t={t}
    >
      {guest.confirmed ? (
        <div className="mt-5 max-w-sm sm:mt-8 md:max-w-none">
          <article className="grid shadow-elevation-3 md:max-w-4xl md:grid-cols-[minmax(0,1fr)_21rem]">
            {/* La souche d'abord, pour être sous les yeux à l'entrée ; à droite
                du billet sur un écran plus large. Les coins rentrants des deux
                morceaux forment les encoches de la perforation. */}
            <TicketStub
              name={guest.name}
              people={guest.people}
              code={formatTicketCode(guest.ticketCode)}
              svg={await ticketQrSvg(guest.ticketCode)}
              t={t}
              className="md:order-last"
            >
              {guest.checkedInAt && (
                <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-positive">
                  <Check className="size-4 shrink-0" aria-hidden="true" />
                  {k("checked_in").replace(
                    "{date}",
                    momentLabel(guest.checkedInAt, locale, BUSINESS_TIME_ZONE),
                  )}
                </p>
              )}
            </TicketStub>
            <TicketDetails event={event} token={token} t={t} locale={locale} />
          </article>

          <div className="mt-6 grid gap-4 md:flex md:items-center md:gap-6">
            <Button asChild variant="outline" size="lg">
              <a href={`/invite/${token}/ticket/pdf`} download>
                <Download aria-hidden="true" />
                {k("download_pdf")}
              </a>
            </Button>
            <p className="max-w-sm text-sm leading-relaxed text-pretty text-ink-300">
              {k("show_at_entrance")}
            </p>
          </div>
        </div>
      ) : (
        <div className="paper plate-lg filet mt-8 max-w-md px-7 py-9 shadow-elevation-3 sm:px-9">
          <h2 className="display-4 text-ink-50">{k("pending_title")}</h2>
          <p className="mt-3 leading-relaxed text-pretty text-ink-300">{k("pending_desc")}</p>
          <Button asChild size="lg" className="mt-7 max-sm:w-full">
            <Link href={`/invite/${token}`}>
              <MailOpen aria-hidden="true" />
              {k("open_invitation")}
            </Link>
          </Button>
        </div>
      )}
    </GuestPage>
  );
}

/** Quand, où, qui appeler : le morceau du billet que l'invité garde. */
function TicketDetails({ event, token, t, locale }) {
  const k = (key) => t(`invite.ticket.${key}`);
  const { stops, contactPhone } = event;
  const day = eventDayLabel(event.eventDate, locale);
  const dial = String(contactPhone ?? "").replace(/[^\d+]/g, "");
  if (!day && !event.time && stops.length === 0 && !contactPhone) return null;

  return (
    <dl className="paper plate-lg filet grid content-center gap-6 px-7 py-8 md:px-9 lg:px-12">
      {(day || event.time) && (
        <Detail label={k("when")}>
          <span className="display-4 block text-ink-50">{day}</span>
          {event.time && <span className="mt-1 block">{timeLabel(event.time, locale)}</span>}
        </Detail>
      )}
      {stops.length > 0 && (
        <Detail label={k(stops.length > 1 ? "program" : "where")}>
          {stops.length > 1 ? (
            <ol className="grid gap-2">
              {stops.map((stop) => (
                <li key={stop.id} className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-2.5">
                  <span data-numeric className="text-ink-300">
                    {timeLabel(stop.time, locale)}
                  </span>
                  <span className="wrap-break-word">
                    {[stop.title, stop.place || stop.address].filter(Boolean).join(", ")}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <>
              <span className="block wrap-break-word">{stops[0].place || stops[0].address}</span>
              {stops[0].place && stops[0].address && (
                <span className="mt-0.5 block text-sm wrap-break-word text-ink-300">
                  {stops[0].address}
                </span>
              )}
            </>
          )}
          <Link href={directionsPath(token)} className="link mt-2.5 inline-block text-sm font-medium">
            {k("directions")}
          </Link>
        </Detail>
      )}
      {contactPhone && (
        <Detail label={k("contact")}>
          {dial ? (
            <a href={`tel:${dial}`} data-numeric className="link">
              {contactPhone}
            </a>
          ) : (
            contactPhone
          )}
        </Detail>
      )}
    </dl>
  );
}

function Detail({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-ink-300">{label}</dt>
      <dd className="mt-1 text-ink-100">{children}</dd>
    </div>
  );
}
