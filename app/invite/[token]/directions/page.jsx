import { getDirectionsByToken } from "@/app/actions/invitation";
import GuestPage from "@/components/invitation/GuestPage";
import DirectionsView from "@/components/itinerary/DirectionsView";
import ClosedDoor from "@/components/site/ClosedDoor";
import Unavailable from "@/components/site/Unavailable";
import { getTranslations } from "@/lib/i18n/server";
import { eventMoment } from "@/lib/invitation/dates";
import { linkReader, privateMetadata } from "@/lib/invitation/private-link";

/**
 * Itinéraire d'un événement, vu par un invité : les étapes sur une carte et
 * un lien vers son application de navigation pour chacune. Accessible avec
 * le jeton de l'invitation (voir getDirectionsByToken) ; ne compte pas comme
 * une ouverture.
 */

const readDirections = linkReader("directions", getDirectionsByToken);

export async function generateMetadata({ params }) {
  const { token } = await params;
  const [{ found }, { t }] = await Promise.all([readDirections(token), getTranslations()]);
  const kind = t("invite.directions.meta_title");
  if (!found) return privateMetadata(null, { title: kind });

  return privateMetadata(found.event, {
    title: `${kind} · ${found.event.title}`,
    description: t("invite.directions.meta_description").replace("{title}", found.event.title),
  });
}

export default async function DirectionsPage({ params }) {
  const { token } = await params;
  const [{ found, failed }, { t, locale }] = await Promise.all([
    readDirections(token),
    getTranslations(),
  ]);
  if (failed) return <Unavailable />;
  if (!found) {
    return <ClosedDoor title={t("invite.invalid_title")} text={t("invite.invalid_desc")} />;
  }

  const { event, space } = found;
  const d = (key) => t(`invite.directions.${key}`);
  const when = eventMoment(event, locale);

  return (
    <GuestPage
      token={token}
      space={space}
      current="directions"
      scene="arrival"
      title={d("title")}
      text={
        <>
          <p className="wrap-break-word">{event.title}</p>
          {when && <p className="text-ink-300">{when}</p>}
        </>
      }
      t={t}
    >
      {event.stops.length > 0 ? (
        <DirectionsView stops={event.stops} />
      ) : (
        <div className="paper plate-lg filet mt-8 max-w-md px-7 py-9 shadow-elevation-3 sm:px-9">
          <h2 className="display-4 text-ink-50">{d("empty_title")}</h2>
          <p className="mt-3 leading-relaxed text-pretty text-ink-300">{d("empty_desc")}</p>
        </div>
      )}
    </GuestPage>
  );
}
