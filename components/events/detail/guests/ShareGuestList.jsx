"use client";

import { useState } from "react";
import { ClipboardList, FileDown, Link2, Loader2, Unlink } from "lucide-react";
import { toast } from "sonner";

import { disableGuestListLink, regenerateGuestListLink } from "@/app/actions/public-link";
import { CopyButton } from "@/components/common/CopyLink";
import ShareLink from "@/components/common/ShareLink";
import { Panel } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { shareFile } from "@/lib/download";
import { answerLabel } from "@/lib/guests/answers";
import { peopleOf } from "@/lib/guests/people";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";

/**
 * Partage de la liste avec le protocole ou la famille : un lien consultable
 * sans compte (/guest-list/<jeton>, lecture seule, sans coordonnées), ou un
 * envoi ponctuel, en PDF (feuille de partage du téléphone) ou en texte.
 */
export default function ShareGuestList({ eventId, eventTitle, guests, guestLink, can }) {
  const { t } = useTranslation();
  const g = (key) => t(`portal.events.details.guests.${key}`);
  const k = (key) => g(`public_link.${key}`);
  const { link, busy, run } = guestLink;
  const [sharing, setSharing] = useState(false);

  /** Même document que l'export de la liste. */
  async function handlePdf() {
    setSharing(true);
    try {
      await shareFile(
        `/dashboard/events/${eventId}/guests/pdf`,
        `${g("export.filename")}.pdf`,
        eventTitle,
      );
    } catch {
      toast.error(g("export.error"));
    } finally {
      setSharing(false);
    }
  }

  /** La liste en texte, à coller dans une conversation. */
  function listText() {
    const lines = [...guests]
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }))
      .map((guest, index) => {
        const people = peopleOf(guest);
        return dotted([
          `${index + 1}. ${guest.name}`,
          people > 1 && k("list_people").replace("{count}", String(people)),
          answerLabel(guest.rsvpStatus, t),
        ]);
      });
    return [
      eventTitle,
      k("list_heading").replace("{count}", String(guests.length)),
      "",
      ...lines,
    ].join("\n");
  }

  return (
    <Panel title={k("list_link_title")} description={k("list_link_desc")}>
      <div className="grid gap-6 p-5 sm:p-6">
        {link.listUrl ? (
          <ShareLink
            url={link.listUrl}
            label={k("list_link_label")}
            whatsappText={k("list_link_whatsapp")
              .replace("{title}", eventTitle)
              .replace("{url}", link.listUrl)}
            disabled={busy}
            regenerate={{
              title: k("list_link_regenerate_title"),
              description: k("list_link_regenerate_desc"),
              onConfirm: () =>
                run(() => regenerateGuestListLink(eventId), k("list_link_regenerated")),
            }}
          >
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => run(() => disableGuestListLink(eventId), k("list_link_disabled"))}
            >
              <Unlink aria-hidden="true" />
              {k("list_link_disable")}
            </Button>
          </ShareLink>
        ) : (
          <Button
            variant="outline"
            className="justify-self-start"
            disabled={busy}
            onClick={() => run(() => regenerateGuestListLink(eventId), k("list_link_created"))}
          >
            {busy ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Link2 aria-hidden="true" />
            )}
            {k("list_link_create")}
          </Button>
        )}

        {can["guest.export"] && (
          <div className="flex flex-wrap items-center gap-x-1 gap-y-2 border-t border-ink-700 pt-5">
            <span className="mr-3 text-sm text-ink-300">{k("list_files_hint")}</span>
            <Button size="sm" variant="ghost" onClick={handlePdf} disabled={sharing}>
              {sharing ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <FileDown aria-hidden="true" />
              )}
              PDF
            </Button>
            <CopyButton
              size="sm"
              variant="ghost"
              icon={ClipboardList}
              text={listText}
              label={k("copy_list")}
            />
          </div>
        )}
      </div>
    </Panel>
  );
}
