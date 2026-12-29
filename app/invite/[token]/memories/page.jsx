import { getMemories } from "@/app/actions/memories";
import GuestPage from "@/components/invitation/GuestPage";
import Guestbook from "@/components/memories/Guestbook";
import PhotoWall from "@/components/memories/PhotoWall";
import ClosedDoor from "@/components/site/ClosedDoor";
import Unavailable from "@/components/site/Unavailable";
import { getTranslations } from "@/lib/i18n/server";
import { linkReader, privateMetadata } from "@/lib/invitation/private-link";

/**
 * Souvenirs d'un événement, vus par un invité : le livre d'or et le mur de
 * photos et vidéos. Accessible avec le jeton de l'invitation (voir
 * app/actions/memories.js) ; ne compte pas comme une ouverture.
 */

const readMemories = linkReader("memories", getMemories);

export async function generateMetadata({ params }) {
  const { token } = await params;
  const [{ found }, { t }] = await Promise.all([readMemories(token), getTranslations()]);
  const kind = t("invite.memories.meta_title");
  if (!found) return privateMetadata(null, { title: kind });

  return privateMetadata(found.event, {
    title: `${kind} · ${found.event.title}`,
    description: t("invite.memories.meta_description").replace("{title}", found.event.title),
  });
}

export default async function MemoriesPage({ params }) {
  const { token } = await params;
  const [{ found, failed }, { t }] = await Promise.all([readMemories(token), getTranslations()]);
  if (failed) return <Unavailable />;
  if (!found) {
    return <ClosedDoor title={t("invite.invalid_title")} text={t("invite.invalid_desc")} />;
  }

  const { event, guest, messages, photos, space } = found;
  const m = (key) => t(`invite.memories.${key}`);

  return (
    <GuestPage
      token={token}
      space={space}
      current="memories"
      scene="memories"
      title={m("title")}
      text={
        <>
          <p className="wrap-break-word">{event.title}</p>
          <p className="mt-1 text-base text-ink-300">{m("subtitle")}</p>
        </>
      }
      t={t}
    >
      <div className="mt-10 grid gap-14 sm:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:items-start lg:gap-14">
        <Guestbook token={token} initialMessages={messages} enabled={event.guestbookEnabled} />
        <PhotoWall
          token={token}
          eventId={event.id}
          initialPhotos={photos}
          initialCount={guest.photoCount}
          initialVideoCount={guest.videoCount}
          enabled={event.photosEnabled}
        />
      </div>
    </GuestPage>
  );
}
