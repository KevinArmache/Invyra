"use client";

import { useState } from "react";
import Link from "next/link";
import { Link2, Loader2, Pause, Play, X } from "lucide-react";
import { toast } from "sonner";

import {
  regeneratePublicLink,
  setPublicLinkEnabled,
  updatePublicLinkSettings,
} from "@/app/actions/public-link";
import SeatStepper from "@/components/common/SeatStepper";
import ShareLink from "@/components/common/ShareLink";
import LinkQr from "@/components/events/detail/guests/LinkQr";
import { Panel, StatusBadge } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "@/lib/i18n/Context";
import { PUBLIC_MAX_GUESTS, PUBLIC_MAX_SEATS, parseGuestLimit } from "@/lib/tickets";

/** Nombre maximal d'inscriptions, et le bouton qui l'enregistre. */
function LimitForm({ value, joinedCount, busy, label, icon: Icon, disabled = false, onSubmit }) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.events.details.guests.public_link.${key}`);
  const [limit, setLimit] = useState(value ? String(value) : "");

  function handleSubmit(event) {
    event.preventDefault();
    const parsed = parseGuestLimit(limit);
    if (parsed) onSubmit(parsed);
    else toast.error(k("limit_invalid"));
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-2">
      <Label htmlFor="link-limit">{k("limit_label")}</Label>
      <div className="flex flex-wrap items-center gap-2.5">
        <Input
          id="link-limit"
          type="number"
          inputMode="numeric"
          min={Math.max(1, joinedCount)}
          max={PUBLIC_MAX_GUESTS}
          required
          value={limit}
          onChange={(event) => setLimit(event.target.value)}
          aria-describedby="link-limit-hint"
          className="w-32"
          data-numeric
        />
        <Button type="submit" variant={Icon ? "default" : "outline"} disabled={busy || disabled}>
          {busy ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            Icon && <Icon aria-hidden="true" />
          )}
          {label}
        </Button>
      </div>
      <p id="link-limit-hint" className="text-xs text-ink-400">
        {k("limit_hint")}
      </p>
    </form>
  );
}

/** Où en sont les inscriptions, sur la limite fixée. */
function Joined({ count, max }) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.events.details.guests.public_link.${key}`);
  const full = Boolean(max) && count >= max;

  return (
    <div>
      <p className="flex items-baseline gap-2.5">
        <span className="numeral text-5xl text-ink-50">{count}</span>
        <span className="text-sm text-ink-300">
          {max ? k("joined_of").replace("{max}", String(max)) : k("joined")}
        </span>
      </p>
      {max && (
        <div
          role="meter"
          aria-label={k("limit_label")}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={Math.min(count, max)}
          className="mt-3 h-1 bg-ink-700"
        >
          <div
            className={`animate-grow-x h-full ${full ? "bg-caution" : "bg-flame"}`}
            style={{ width: `${Math.min(100, (count / max) * 100)}%` }}
          />
        </div>
      )}
      {full && <p className="mt-2.5 text-sm text-caution">{k("joined_full")}</p>}
    </div>
  );
}

/**
 * Lien unique de l'invitation (voir app/actions/public-link.js) : une seule
 * adresse à partager, chaque personne y saisit son nom et obtient son
 * invitation personnelle. Les inscrits rejoignent la liste de l'onglet.
 *
 * L'hôte fixe le nombre maximal d'inscriptions avant d'ouvrir le lien. Le QR
 * code se télécharge en PNG pour un faire-part ou une affiche.
 *
 * @param {{ link: object, busy: boolean, run: Function }} props.guestLink
 *   voir useGuestLink
 * @param {boolean} props.hasTemplate  sans modèle, la page du lien serait vide
 * @param {() => void} [props.onClose]  retour au choix entre liste et lien
 */
export default function SingleLink({
  eventId,
  eventTitle,
  guestLink,
  joinedCount,
  hasTemplate,
  can,
  onClose,
}) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.events.details.guests.public_link.${key}`);
  const { link, busy, run } = guestLink;
  // Le pas des places répond tout de suite ; le serveur suit.
  const [seats, setSeats] = useState(link.maxSeats);

  async function handleSeats(value) {
    setSeats(value);
    const saved = await run(
      () => updatePublicLinkSettings(eventId, { maxSeats: value }),
      k("saved"),
    );
    if (!saved) setSeats(link.maxSeats);
  }

  const openForm = (
    <LimitForm
      value={link.maxGuests}
      joinedCount={joinedCount}
      busy={busy}
      disabled={!hasTemplate}
      label={k(link.url ? "resume" : "enable")}
      icon={link.url ? Play : Link2}
      onSubmit={(limit) =>
        run(() => setPublicLinkEnabled(eventId, true, limit), k("enabled"))
      }
    />
  );

  return (
    <Panel
      title={k("title")}
      action={
        <div className="flex items-center gap-3">
          {link.url && (
            <StatusBadge
              status={link.enabled ? "active" : "draft"}
              label={k(link.enabled ? "status_on" : "status_off")}
            />
          )}
          {onClose && (
            <Button size="icon-sm" variant="ghost" onClick={onClose} aria-label={t("common.close")}>
              <X aria-hidden="true" />
            </Button>
          )}
        </div>
      }
    >
      {link.enabled ? (
        <div className="grid gap-8 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-12">
          <div className="grid min-w-0 content-start gap-8">
            <ShareLink
              url={link.url}
              label={k("title")}
              whatsappText={k("whatsapp_message")
                .replace("{title}", eventTitle)
                .replace("{url}", link.url)}
              disabled={busy}
              regenerate={{
                title: k("regenerate_title"),
                description: k("regenerate_desc"),
                onConfirm: () => run(() => regeneratePublicLink(eventId), k("regenerated")),
              }}
            >
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => run(() => setPublicLinkEnabled(eventId, false), k("paused"))}
              >
                <Pause aria-hidden="true" />
                {k("pause")}
              </Button>
            </ShareLink>

            <div className="grid gap-8 border-t border-ink-700 pt-7 sm:grid-cols-2 xl:grid-cols-3">
              <Joined count={joinedCount} max={link.maxGuests} />
              <LimitForm
                // Une limite enregistrée remplace la saisie.
                key={link.maxGuests}
                value={link.maxGuests}
                joinedCount={joinedCount}
                busy={busy}
                label={t("common.save")}
                onSubmit={(limit) =>
                  run(() => updatePublicLinkSettings(eventId, { maxGuests: limit }), k("saved"))
                }
              />
              <div className="grid content-start gap-2">
                <p className="text-sm font-medium text-ink-100">{k("seats_label")}</p>
                <SeatStepper
                  value={seats}
                  max={PUBLIC_MAX_SEATS}
                  onChange={handleSeats}
                  disabled={busy}
                  label={k("seats_label")}
                  lessLabel={t("common.fewer_seats")}
                  moreLabel={t("common.more_seats")}
                  className="justify-self-start"
                />
                <p className="text-xs text-ink-400">{k("seats_hint")}</p>
              </div>
            </div>
          </div>
          <LinkQr url={link.url} title={eventTitle} />
        </div>
      ) : (
        <div className="grid gap-8 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:gap-12">
          <div>
            {link.url ? (
              <>
                <p className="max-w-xl leading-relaxed text-ink-300">{k("paused_desc")}</p>
                {joinedCount > 0 && (
                  <div className="mt-6 max-w-xs">
                    <Joined count={joinedCount} max={link.maxGuests} />
                  </div>
                )}
              </>
            ) : (
              <ol className="grid max-w-xl gap-4 leading-relaxed text-ink-300">
                {["step_1", "step_2", "step_3"].map((key, index) => (
                  <li key={key} className="grid grid-cols-[2rem_minmax(0,1fr)] items-baseline">
                    <span aria-hidden="true" className="numeral text-3xl text-flame">
                      {index + 1}
                    </span>
                    {k(key)}
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div className="grid content-start gap-3">
            {openForm}
            {!hasTemplate && (
              <p className="text-sm text-caution">
                {k("needs_template")}
                {can["event.design"] && (
                  <>
                    {" "}
                    <Link href={`/dashboard/events/${eventId}/template`} className="link">
                      {t("portal.events.edit.select_template")}
                    </Link>
                  </>
                )}
              </p>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}
