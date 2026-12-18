"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ClipboardList,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  Link2,
  ListChecks,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  RefreshCw,
  Unlink,
} from "lucide-react";
import { toast } from "sonner";

import {
  disableGuestListLink,
  regenerateGuestListLink,
  regeneratePublicLink,
  setPublicLinkEnabled,
  updatePublicLinkSettings,
} from "@/app/actions/public-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Panel } from "@/components/shell/primitives";
import { shareFile } from "@/lib/download";
import { slugify } from "@/lib/pdf/filename";
import { linkQrPngDataUrl, linkQrSvg } from "@/lib/qr-svg";
import { useTranslation } from "@/lib/i18n/Context";
import {
  PUBLIC_MAX_GUESTS,
  PUBLIC_MAX_SEATS,
  expectedPeople,
  parseGuestLimit,
} from "@/lib/tickets";

const SEAT_OPTIONS = Array.from({ length: PUBLIC_MAX_SEATS }, (_, index) => index + 1);

/** Clé de traduction du statut d'un invité (voir guests.status). */
function statusKey(rsvpStatus) {
  if (rsvpStatus === "confirmed") return "attending";
  if (rsvpStatus === "declined" || rsvpStatus === "maybe") return rsvpStatus;
  return "pending";
}

/**
 * Lien unique de l'invitation, en tête de l'onglet Invités (voir
 * app/actions/public-link.js) : un seul lien à partager, chaque personne y
 * saisit son nom et obtient son invitation personnelle. Les inscrits
 * rejoignent la liste ci-dessous avec le badge « Via le lien ».
 *
 * L'hôte fixe le nombre maximal d'inscriptions avant d'activer le lien ; le
 * panneau montre ensuite où en sont les inscriptions.
 *
 * La liste des invités se partage d'ici par un lien que n'importe qui peut
 * ouvrir sans compte (/guest-list/<jeton>, en lecture seule et sans
 * coordonnées), ou en fichier : PDF (feuille de partage du téléphone, ou
 * téléchargement) ou texte copié.
 *
 * Lien unique ou liste d'invités : un événement qui a des invités ajoutés à
 * la main (`listCount`) ne peut pas ouvrir le lien.
 *
 * Le QR code du lien se télécharge en PNG, assez grand pour être imprimé sur
 * un faire-part ou une affiche.
 *
 * @param {{ canManage: boolean, enabled: boolean, url: string | null, maxSeats: number, maxGuests: number | null, listUrl: string | null }} props.link
 * @param {Array<object>} props.joined  invités inscrits par le lien
 * @param {number} props.listCount  invités ajoutés à la main
 * @param {boolean} props.hasTemplate  sans modèle, la page du lien serait vide
 */
export default function PublicLinkPanel({
  eventId,
  eventTitle,
  link: initialLink,
  joined = [],
  listCount = 0,
  hasTemplate,
}) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.events.details.guests.public_link.${key}`);
  const router = useRouter();
  const [link, setLink] = useState(initialLink);
  const [limit, setLimit] = useState(initialLink.maxGuests ? String(initialLink.maxGuests) : "");
  const [busy, setBusy] = useState(null);
  const [copied, setCopied] = useState(false);
  const [qrSvg, setQrSvg] = useState("");

  const joinedCount = joined.length;
  const maxGuests = link.maxGuests;
  const isFull = Boolean(maxGuests) && joinedCount >= maxGuests;
  const limitValue = parseGuestLimit(limit);
  const listMode = listCount > 0;

  useEffect(() => {
    if (!link.enabled || !link.url) return;
    let cancelled = false;
    linkQrSvg(link.url).then((svg) => {
      if (!cancelled) setQrSvg(svg);
    });
    return () => {
      cancelled = true;
    };
  }, [link.enabled, link.url]);

  /** Lance une action du serveur et reprend l'état du lien qu'elle renvoie. */
  async function run(name, action, successKey) {
    setBusy(name);
    try {
      const next = await action();
      setLink(next);
      // La limite enregistrée remplace la saisie, sauf quand l'action ne la
      // concerne pas (une saisie en cours n'est pas perdue).
      if (name === "limit" || name === "enable") {
        setLimit(next.maxGuests ? String(next.maxGuests) : "");
      }
      if (successKey) toast.success(k(successKey));
      // L'aperçu de l'événement propose aussi le lien : il se met à jour.
      router.refresh();
    } catch (caught) {
      toast.error(caught.message || t("common.error"));
    } finally {
      setBusy(null);
    }
  }

  /** Active ou réactive le lien, avec la limite saisie. */
  function handleOpen(submitEvent) {
    submitEvent.preventDefault();
    if (!limitValue) {
      toast.error(k("limit_invalid"));
      return;
    }
    run("enable", () => setPublicLinkEnabled(eventId, true, limitValue), "enabled");
  }

  function handleSaveLimit(submitEvent) {
    submitEvent.preventDefault();
    if (!limitValue) {
      toast.error(k("limit_invalid"));
      return;
    }
    run("limit", () => updatePublicLinkSettings(eventId, { maxGuests: limitValue }), "saved");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      toast.success(k("copied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("common.error"));
    }
  }

  async function handleCopyListLink() {
    try {
      await navigator.clipboard.writeText(link.listUrl);
      toast.success(k("list_link_copied"));
    } catch {
      toast.error(t("common.error"));
    }
  }

  async function handleDownloadQr() {
    setBusy("qr");
    try {
      const anchor = document.createElement("a");
      anchor.href = await linkQrPngDataUrl(link.url);
      anchor.download = `qr-${slugify(eventTitle)}.png`;
      anchor.click();
    } catch {
      toast.error(t("common.error"));
    } finally {
      setBusy(null);
    }
  }

  /** PDF de la liste (même route que l'export de l'onglet Invités). */
  async function handleShareList() {
    setBusy("share");
    try {
      await shareFile(
        `/dashboard/events/${eventId}/guests/pdf`,
        `${t("portal.events.details.guests.export.filename")}.pdf`,
        eventTitle,
      );
    } catch {
      toast.error(t("portal.events.details.guests.export.error"));
    } finally {
      setBusy(null);
    }
  }

  /** Liste en texte, à coller dans WhatsApp : noms, personnes et réponse. */
  async function handleCopyList() {
    const lines = [...joined]
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }))
      .map((guest, index) => {
        const people = guest.rsvpStatus === "confirmed" ? expectedPeople(guest) : guest.seats;
        return [
          `${index + 1}. ${guest.name}`,
          people > 1 ? k("list_people").replace("{count}", String(people)) : null,
          t(`portal.events.details.guests.status.${statusKey(guest.rsvpStatus)}`),
        ]
          .filter(Boolean)
          .join(" · ");
      });
    const count = maxGuests ? `${joinedCount} / ${maxGuests}` : String(joinedCount);
    const text = [eventTitle, k("list_heading").replace("{count}", count), "", ...lines].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      toast.success(k("list_copied"));
    } catch {
      toast.error(t("common.error"));
    }
  }

  const listWhatsappHref = link.listUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        k("list_link_whatsapp").replace("{title}", eventTitle).replace("{url}", link.listUrl),
      )}`
    : null;

  const whatsappHref = link.url
    ? `https://wa.me/?text=${encodeURIComponent(
        k("whatsapp_message").replace("{title}", eventTitle).replace("{url}", link.url),
      )}`
    : null;

  const joinedLabel =
    joinedCount === 0
      ? k("joined_none")
      : (joinedCount === 1 ? k("joined_one") : k("joined_other")).replace(
          "{count}",
          String(joinedCount),
        );

  /** Champ de la limite d'inscriptions ; `save` ajoute son bouton. */
  const limitField = (save) => (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Label htmlFor="public-limit" className="font-normal text-ink-300">
          {k("limit_label")}
        </Label>
        <Input
          id="public-limit"
          type="number"
          inputMode="numeric"
          min={Math.max(1, joinedCount)}
          max={PUBLIC_MAX_GUESTS}
          step={1}
          required
          value={limit}
          onChange={(changeEvent) => setLimit(changeEvent.target.value)}
          aria-describedby="public-limit-hint"
          className="h-8 w-28"
          data-numeric
        />
        {save && limitValue !== maxGuests && (
          <Button type="submit" size="sm" variant="outline" disabled={busy !== null}>
            {busy === "limit" ? <Loader2 className="animate-spin" /> : <Check />}
            {k("limit_save")}
          </Button>
        )}
      </div>
      <p id="public-limit-hint" className="text-xs text-ink-400">
        {k("limit_hint")}
      </p>
    </div>
  );

  /** Inscriptions reçues, sur la limite quand il y en a une. */
  const joinedSummary = maxGuests ? (
    <div className="mr-auto grid min-w-48 flex-1 gap-1.5">
      <p data-numeric className="text-sm text-ink-300">
        {k("joined_progress")
          .replace("{count}", String(joinedCount))
          .replace("{max}", String(maxGuests))}
      </p>
      <div
        role="progressbar"
        aria-label={k("limit_label")}
        aria-valuemin={0}
        aria-valuemax={maxGuests}
        aria-valuenow={Math.min(joinedCount, maxGuests)}
        className="h-1.5 max-w-xs overflow-hidden rounded-full bg-secondary"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${isFull ? "bg-caution" : "bg-gold"}`}
          style={{ width: `${Math.min(100, (joinedCount / maxGuests) * 100)}%` }}
        />
      </div>
      {isFull && <p className="text-xs text-caution">{k("joined_full")}</p>}
    </div>
  ) : (
    <p data-numeric className="mr-auto text-sm text-ink-300">
      {joinedLabel}
    </p>
  );

  /**
   * Partage de la liste : lien consultable sans compte, puis fichiers (PDF,
   * texte) une fois des personnes inscrites.
   */
  const shareList = (
    <section aria-labelledby="guest-list-link-title" className="grid gap-3 border-t border-border/60 pt-4">
      <div className="grid gap-1">
        <h3
          id="guest-list-link-title"
          className="flex items-center gap-2 text-sm font-medium text-foreground"
        >
          <ListChecks className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          {k("list_link_title")}
        </h3>
        <p className="text-xs leading-relaxed text-ink-400">{k("list_link_desc")}</p>
      </div>

      {link.listUrl ? (
        <div className="grid min-w-0 gap-2">
          <Input
            readOnly
            value={link.listUrl}
            aria-label={k("list_link_label")}
            onFocus={(focusEvent) => focusEvent.target.select()}
            className="font-mono text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={handleCopyListLink}>
              <Copy />
              {k("copy")}
            </Button>
            <Button size="sm" variant="outline" asChild>
              <a href={listWhatsappHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle />
                {k("whatsapp")}
              </a>
            </Button>
            <Button size="sm" variant="outline" asChild>
              <a href={link.listUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink />
                {k("open")}
              </a>
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-ink-400 hover:text-foreground"
                  disabled={busy !== null}
                >
                  {busy === "list-regenerate" ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                  {k("regenerate")}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{k("list_link_regenerate_title")}</AlertDialogTitle>
                  <AlertDialogDescription>{k("list_link_regenerate_desc")}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() =>
                      run(
                        "list-regenerate",
                        () => regenerateGuestListLink(eventId),
                        "list_link_regenerated",
                      )
                    }
                  >
                    {k("regenerate")}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button
              size="sm"
              variant="ghost"
              className="text-ink-400 hover:text-foreground"
              onClick={() =>
                run("list-disable", () => disableGuestListLink(eventId), "list_link_disabled")
              }
              disabled={busy !== null}
            >
              {busy === "list-disable" ? <Loader2 className="animate-spin" /> : <Unlink />}
              {k("list_link_disable")}
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              run("list-create", () => regenerateGuestListLink(eventId), "list_link_created")
            }
            disabled={busy !== null}
          >
            {busy === "list-create" ? <Loader2 className="animate-spin" /> : <Link2 />}
            {k("list_link_create")}
          </Button>
        </div>
      )}

      {joinedCount > 0 && (
        <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
          <span className="mr-2 text-xs text-ink-400">{k("list_files_hint")}</span>
          <Button size="sm" variant="ghost" onClick={handleShareList} disabled={busy !== null}>
            {busy === "share" ? <Loader2 className="animate-spin" /> : <FileDown />}
            {k("list_pdf")}
          </Button>
          <Button size="sm" variant="ghost" onClick={handleCopyList} disabled={busy !== null}>
            <ClipboardList />
            {k("copy_list")}
          </Button>
        </div>
      )}
    </section>
  );

  /** L'événement a une liste d'invités : le lien ne peut pas s'ouvrir. */
  const listModeNotice = (
    <div className="flex gap-3 rounded-lg border border-border bg-secondary/40 p-4">
      <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
      <div className="grid gap-1">
        <p className="text-sm font-medium text-foreground">{k("list_mode_title")}</p>
        <p className="text-sm text-ink-400">{k("list_mode_desc")}</p>
      </div>
    </div>
  );

  return (
    <Panel
      title={k("title")}
      description={k("desc")}
      action={
        link.canManage && link.url ? (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs ${
              link.enabled
                ? "border-positive/30 bg-positive/10 text-positive"
                : "border-border bg-secondary text-ink-300"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${link.enabled ? "bg-positive" : "bg-ink-400"}`}
            />
            {link.enabled ? k("status_on") : k("status_off")}
          </span>
        ) : null
      }
    >
      <div className="p-5">
        {!link.canManage ? (
          <p className="text-sm text-ink-400">{k("viewer_hint")}</p>
        ) : !link.url ? (
          listMode ? (
            listModeNotice
          ) : (
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
              <div className="grid gap-3">
                <ol className="grid gap-1.5 text-sm text-ink-300">
                  {["step_1", "step_2", "step_3"].map((key, index) => (
                    <li key={key} className="flex gap-2.5">
                      <span
                        data-numeric
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-gold/30 text-[10px] text-gold"
                      >
                        {index + 1}
                      </span>
                      {k(key)}
                    </li>
                  ))}
                </ol>
                <p className="text-xs text-ink-400">{k("choice_hint")}</p>
              </div>
              <form onSubmit={handleOpen} className="grid gap-3 sm:w-72">
                {limitField(false)}
                <Button type="submit" disabled={!hasTemplate || busy !== null}>
                  {busy === "enable" ? <Loader2 className="animate-spin" /> : <Link2 />}
                  {k("enable")}
                </Button>
                {!hasTemplate && (
                  <Link
                    href={`/dashboard/events/${eventId}/template`}
                    className="text-xs text-gold underline-offset-4 hover:underline"
                  >
                    {k("needs_template")}
                  </Link>
                )}
              </form>
            </div>
          )
        ) : !link.enabled ? (
          <div className="grid gap-4">
            {listMode ? (
              listModeNotice
            ) : (
              <form
                onSubmit={handleOpen}
                className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
              >
                <div className="grid gap-3">
                  <p className="text-sm text-ink-300">{k("paused_desc")}</p>
                  {limitField(false)}
                </div>
                <Button type="submit" disabled={busy !== null} className="shrink-0">
                  {busy === "enable" ? <Loader2 className="animate-spin" /> : <Play />}
                  {k("resume")}
                </Button>
              </form>
            )}
            {joinedCount > 0 && <div className="flex">{joinedSummary}</div>}
            {shareList}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="grid min-w-0 content-start gap-3">
              <Input
                readOnly
                value={link.url}
                aria-label={k("title")}
                onFocus={(focusEvent) => focusEvent.target.select()}
                className="font-mono text-xs"
              />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={handleCopy}>
                  {copied ? <Check className="animate-pop" /> : <Copy />}
                  {k("copy")}
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                    <MessageCircle />
                    {k("whatsapp")}
                  </a>
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <a href={link.url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink />
                    {k("open")}
                  </a>
                </Button>
              </div>

              <form onSubmit={handleSaveLimit} className="mt-1 grid gap-2">
                {limitField(true)}
                {!maxGuests && <p className="text-xs text-caution">{k("limit_missing")}</p>}
              </form>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span id="public-seats-label" className="text-sm text-ink-300">
                  {k("seats_label")}
                </span>
                <Select
                  value={String(link.maxSeats)}
                  onValueChange={(value) =>
                    run("seats", () => updatePublicLinkSettings(eventId, { maxSeats: value }), "saved")
                  }
                  disabled={busy !== null}
                >
                  <SelectTrigger size="sm" className="w-20" aria-labelledby="public-seats-label">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SEAT_OPTIONS.map((count) => (
                      <SelectItem key={count} value={String(count)}>
                        {count}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-xs text-ink-400">{k("seats_hint")}</span>
              </div>

              <div className="flex flex-wrap items-center gap-x-1 gap-y-2 border-t border-border/60 pt-3">
                {joinedSummary}
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-ink-400 hover:text-foreground"
                  onClick={() => run("pause", () => setPublicLinkEnabled(eventId, false), "paused")}
                  disabled={busy !== null}
                >
                  {busy === "pause" ? <Loader2 className="animate-spin" /> : <Pause />}
                  {k("pause")}
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-ink-400 hover:text-foreground"
                      disabled={busy !== null}
                    >
                      {busy === "regenerate" ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                      {k("regenerate")}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{k("regenerate_title")}</AlertDialogTitle>
                      <AlertDialogDescription>{k("regenerate_desc")}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() =>
                          run("regenerate", () => regeneratePublicLink(eventId), "regenerated")
                        }
                      >
                        {k("regenerate")}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>

              {shareList}
            </div>

            <figure className="flex flex-row items-center gap-4 sm:flex-col sm:items-center sm:gap-2">
              <span className="block h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-gold/25 bg-white p-1.5">
                {qrSvg && (
                  // eslint-disable-next-line @next/next/no-img-element -- SVG généré sur place (data URI), rien à optimiser
                  <img
                    src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`}
                    alt={k("qr_alt")}
                    width={112}
                    height={112}
                    className="h-full w-full"
                  />
                )}
              </span>
              <figcaption className="grid gap-1.5 sm:justify-items-center">
                <span className="text-xs text-ink-400 sm:text-center">{k("qr_hint")}</span>
                <Button size="sm" variant="outline" onClick={handleDownloadQr} disabled={busy === "qr"}>
                  {busy === "qr" ? <Loader2 className="animate-spin" /> : <Download />}
                  {k("qr_download")}
                </Button>
              </figcaption>
            </figure>
          </div>
        )}
      </div>
    </Panel>
  );
}
