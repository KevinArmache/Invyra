"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Ticket } from "lucide-react";
import { toast } from "sonner";

import { saveRsvpDetails } from "@/app/actions/invitation";
import Field from "@/components/common/Field";
import LitCandle from "@/components/common/LitCandle";
import SeatStepper from "@/components/common/SeatStepper";
import TicketStub from "@/components/invitation/TicketStub";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Le carton-réponse : il monte par-dessus l'invitation quand l'invité vient de
 * répondre depuis le modèle.
 *
 * - « confirmé » : une bougie s'allume ; nombre de personnes (si plusieurs
 *   places lui sont réservées), régime et mot pour les hôtes, puis son billet ;
 * - « décliné » ou « peut-être » : un mot pour les hôtes, facultatif.
 *
 * Il vit hors de l'iframe du modèle : il fonctionne avec tous les modèles, sans
 * toucher à leur code. Le statut est déjà enregistré quand il s'ouvre : « Plus
 * tard » ne fait rien perdre.
 *
 * @param {"confirmed"|"declined"|"maybe"} props.status
 * @param {object} props.guest  invité tel que renvoyé par les actions
 *   (name, email, seats, attending_count, dietary_restrictions, notes)
 * @param {(guest: object) => void} props.onSaved
 */
export default function RsvpDetailsSheet({ open, onOpenChange, status, token, guest, onSaved }) {
  const { t } = useTranslation();
  const [ticket, setTicket] = useState(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        // Pas de focus d'office sur le premier champ (ni de clavier qui s'ouvre
        // sur téléphone) : il va au carton lui-même.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          event.currentTarget.focus();
        }}
        className={`max-h-[94dvh] gap-6 max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:max-w-full max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:px-5 max-sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:max-w-md ${
          ticket ? "" : "paper"
        }`}
      >
        {ticket ? (
          <TicketStep
            ticket={ticket}
            guest={guest}
            token={token}
            t={t}
            onClose={() => onOpenChange(false)}
          />
        ) : (
          <ReplyCard
            status={status}
            token={token}
            guest={guest}
            onTicket={setTicket}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ReplyCard({ status, token, guest, onTicket, onClose, onSaved }) {
  const { t } = useTranslation();
  const s = (key) => t(`invite.rsvp_sheet.${key}`);
  const act = useAction(s("error"));
  const confirmed = status === "confirmed";
  const seats = Math.max(1, guest.seats ?? 1);

  const [count, setCount] = useState(Math.min(seats, guest.attending_count ?? seats));
  const [dietary, setDietary] = useState(guest.dietary_restrictions ?? "");
  const [notes, setNotes] = useState(guest.notes ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    const result = await act(() =>
      saveRsvpDetails(
        token,
        confirmed ? { attendingCount: count, dietaryRestrictions: dietary, notes } : { notes },
      ),
    );
    setSaving(false);
    if (!result) return;

    onSaved(result.guest);
    if (result.ticket && confirmed) {
      onTicket(result.ticket);
      return;
    }
    if (notes.trim()) toast.success(s("note_sent"));
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5">
      <div className="flex items-start gap-4 pr-9">
        {confirmed && <LitCandle className="w-12" />}
        <div className="min-w-0">
          <DialogTitle className="pr-0 wrap-break-word">
            {confirmed
              ? s("confirmed_title").replace("{name}", guest.name.trim())
              : s(`${status}_title`)}
          </DialogTitle>
          <DialogDescription className="mt-2">{s(`${status}_desc`)}</DialogDescription>
        </div>
      </div>

      {confirmed && seats > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-ink-700 py-4">
          <div>
            <p className="text-sm font-medium text-ink-100">{s("people_label")}</p>
            <p className="mt-1 text-xs text-ink-400">
              {s("people_hint").replace("{count}", String(seats))}
            </p>
          </div>
          <SeatStepper
            value={count}
            max={seats}
            onChange={setCount}
            label={s("people_label")}
            lessLabel={t("common.fewer_people")}
            moreLabel={t("common.more_people")}
          />
        </div>
      )}

      {confirmed && (
        <Field label={s("dietary_label")} htmlFor="rsvp-dietary">
          <Input
            id="rsvp-dietary"
            value={dietary}
            onChange={(event) => setDietary(event.target.value)}
            placeholder={s("dietary_placeholder")}
            maxLength={200}
            autoComplete="off"
          />
        </Field>
      )}

      <Field label={s("notes_label")} htmlFor="rsvp-notes">
        <Textarea
          id="rsvp-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder={s("notes_placeholder")}
          maxLength={500}
          rows={3}
        />
      </Field>

      <div className="mt-1 grid gap-1.5 sm:flex sm:flex-row-reverse sm:justify-start sm:gap-3">
        <Button type="submit" size="lg" disabled={saving}>
          {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
          {s(confirmed ? "submit" : "send")}
        </Button>
        <Button type="button" variant="ghost" size="lg" onClick={onClose} disabled={saving}>
          {s("later")}
        </Button>
      </div>
    </form>
  );
}

/** Après une confirmation : le billet, déjà bon à montrer. */
function TicketStep({ ticket, guest, token, t, onClose }) {
  const s = (key) => t(`invite.rsvp_sheet.${key}`);
  return (
    <div className="animate-appear grid gap-5">
      <div className="pr-9">
        <DialogTitle className="pr-0">{s("ticket_title")}</DialogTitle>
        <DialogDescription className="mt-2 wrap-break-word">
          {s("ticket_desc")}
          {/* Tous les invités n'ont pas donné d'adresse e-mail. */}
          {guest.email && ` ${s("ticket_mailed").replace("{email}", guest.email)}`}
        </DialogDescription>
      </div>
      <TicketStub
        name={guest.name}
        people={ticket.people}
        code={ticket.code}
        svg={ticket.svg}
        t={t}
      />
      <div className="grid gap-1.5 sm:grid-cols-2">
        <Button asChild size="lg">
          <Link href={`/invite/${token}/ticket`}>
            <Ticket aria-hidden="true" />
            {s("view_ticket")}
          </Link>
        </Button>
        <Button variant="ghost" size="lg" onClick={onClose}>
          {s("back")}
        </Button>
      </div>
    </div>
  );
}
