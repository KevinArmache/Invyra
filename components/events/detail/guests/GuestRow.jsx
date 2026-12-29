"use client";

import { memo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Ellipsis,
  FileDown,
  Loader2,
  Mail,
  MessageCircle,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { markWhatsAppSent, sendInvitationEmail } from "@/app/actions/notify";
import { RsvpMark } from "@/components/common/Rsvp";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAction } from "@/hooks/useAction";
import { useTimeZone } from "@/hooks/useTimeZone";
import { downloadFile } from "@/lib/download";
import { answerLabel, answerOf } from "@/lib/guests/answers";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";
import { clockLabel, momentLabel } from "@/lib/invitation/dates";
import { guestWhatsappUrl } from "@/lib/share";

/**
 * Places de l'invité : « 3 places », ou « 2 sur 3 » une fois qu'il a confirmé
 * et précisé combien ils seront. Rien pour une seule place.
 */
function seatsLabel(guest, g) {
  if (guest.seats <= 1) return null;
  if (guest.rsvpStatus === "confirmed" && guest.attendingCount != null) {
    return g("attending_badge")
      .replace("{attending}", String(guest.attendingCount))
      .replace("{seats}", String(guest.seats));
  }
  return g("seats_badge").replace("{count}", String(guest.seats));
}

/** Où en est l'invitation : entrée le jour J, ouverte, ou pas encore. */
function progressLabel(guest, g, locale, timeZone) {
  if (guest.checkedInAt) {
    return g("arrived_badge").replace("{time}", clockLabel(guest.checkedInAt, locale, timeZone));
  }
  if (!guest.invitationViewedAt) return g("not_opened");
  return g("opened_on").replace("{date}", momentLabel(guest.invitationViewedAt, locale, timeZone));
}

/**
 * Un invité : sa réponse, où en est son invitation, et les deux façons de la
 * lui envoyer. Le reste (PDF, modification, suppression) tient dans le menu.
 */
function GuestRow({ guest, eventId, eventTitle, hasTemplate, can, onEdit, onDelete }) {
  const { t, locale } = useTranslation();
  const g = (key) => t(`portal.events.details.guests.${key}`);
  const router = useRouter();
  const act = useAction();
  const timeZone = useTimeZone();
  const [busy, setBusy] = useState(null);

  const emailSent = Boolean(guest.emailSentAt);
  const whatsappSent = Boolean(guest.whatsappSentAt);
  const canSend = can["guest.send"] && hasTemplate;
  // Le filet désigne ce qui reste à faire : inviter ceux qui n'ont rien reçu.
  const sendVariant = guest.invitationSentAt ? "ghost" : "outline";
  const seats = seatsLabel(guest, g);
  const remarks = dotted([guest.dietaryRestrictions, guest.notes]);
  const hasMenu = hasTemplate || can["guest.edit"] || can["guest.delete"];

  async function handleEmail() {
    setBusy("email");
    if (await act(() => sendInvitationEmail(guest.id))) {
      toast.success(g("email_sent").replace("{name}", guest.name));
      router.refresh();
    }
    setBusy(null);
  }

  async function handleWhatsApp() {
    if (await act(() => markWhatsAppSent(guest.id))) router.refresh();
  }

  /** Invitation de cet invité en PDF, à son nom (route invitation/pdf). */
  async function handlePdf() {
    setBusy("menu");
    try {
      await downloadFile(
        `/dashboard/events/${eventId}/invitation/pdf?guest=${encodeURIComponent(guest.id)}`,
        "invitation.pdf",
      );
    } catch {
      toast.error(t("common.pdf_error"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <li className="grid gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6 lg:grid-cols-[minmax(0,1fr)_15rem_auto]">
      <div className="min-w-0">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-2.5">
          <span className="min-w-0 font-medium wrap-break-word text-ink-50">{guest.name}</span>
          {seats && (
            <span data-numeric className="text-[0.8125rem] text-ink-300">
              {seats}
            </span>
          )}
        </p>
        {/* Un invité inscrit par le lien unique peut n'avoir que son téléphone. */}
        <p className="mt-0.5 text-sm wrap-break-word text-ink-400">
          {dotted([guest.email || guest.phone, guest.source === "link" && g("via_link")])}
        </p>
        {remarks && <p className="mt-1.5 text-sm wrap-break-word text-ink-300">{remarks}</p>}
      </div>

      <div className="text-sm">
        <p className="flex items-center gap-2.5 text-ink-100">
          <RsvpMark answer={answerOf(guest)} className="ml-[3px]" />
          {answerLabel(guest.rsvpStatus, t)}
        </p>
        <p className={`mt-0.5 text-xs ${guest.checkedInAt ? "text-positive" : "text-ink-400"}`}>
          {progressLabel(guest, g, locale, timeZone)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:max-lg:col-start-2 sm:max-lg:row-span-2 sm:max-lg:row-start-1 sm:justify-end">
        {guest.email && canSend && (
          <Button
            size="sm"
            variant={sendVariant}
            onClick={handleEmail}
            disabled={busy !== null}
            aria-label={g(emailSent ? "email_again" : "email_first").replace("{name}", guest.name)}
          >
            {busy === "email" ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : emailSent ? (
              <Check className="text-positive" aria-hidden="true" />
            ) : (
              <Mail aria-hidden="true" />
            )}
            {g("table.email")}
          </Button>
        )}
        {guest.phone && canSend && (
          <Button size="sm" variant={sendVariant} asChild>
            <a
              href={guestWhatsappUrl(guest, eventTitle)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsApp}
              aria-label={g(whatsappSent ? "whatsapp_again" : "whatsapp_first").replace(
                "{name}",
                guest.name,
              )}
            >
              {whatsappSent ? (
                <Check className="text-positive" aria-hidden="true" />
              ) : (
                <MessageCircle aria-hidden="true" />
              )}
              {g("table.whatsapp")}
            </a>
          </Button>
        )}
        {hasMenu && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                disabled={busy !== null}
                className="max-sm:ml-auto"
                aria-label={g("actions_for").replace("{name}", guest.name)}
              >
                {busy === "menu" ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Ellipsis aria-hidden="true" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {can["guest.edit"] && (
                <DropdownMenuItem onSelect={() => onEdit(guest)}>
                  <Pencil aria-hidden="true" />
                  {g("edit")}
                </DropdownMenuItem>
              )}
              {hasTemplate && (
                <DropdownMenuItem onSelect={handlePdf}>
                  <FileDown aria-hidden="true" />
                  {g("download_invitation")}
                </DropdownMenuItem>
              )}
              {can["guest.delete"] && (
                <>
                  {(hasTemplate || can["guest.edit"]) && <DropdownMenuSeparator />}
                  <DropdownMenuItem variant="destructive" onSelect={() => onDelete(guest)}>
                    <Trash2 aria-hidden="true" />
                    {g("remove")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </li>
  );
}

// Une frappe dans la recherche ne relit pas des centaines de lignes.
export default memo(GuestRow);
