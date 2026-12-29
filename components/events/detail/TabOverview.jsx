"use client";

import { useState } from "react";
import Link from "next/link";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { CopyButton } from "@/components/common/CopyLink";
import { guestsPerLight } from "@/components/common/GuestLotus";
import { RsvpFigures } from "@/components/common/Rsvp";
import EventLotus from "@/components/events/detail/EventLotus";
import InvitationPreview from "@/components/invitation/InvitationPreview";
import { EmptyState, Panel } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/download";
import { countAnswers } from "@/lib/guests/answers";
import { headcount } from "@/lib/guests/people";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Ce que l'on veut savoir en ouvrant la fiche : qui vient, à quoi ressemble
 * l'invitation, et ce qui y est écrit.
 *
 * @param {Record<string, boolean>} props.can  droits de la personne connectée
 */
export default function TabOverview({ event, guests, sampleEvent, publicLink = null, can }) {
  const { t } = useTranslation();
  const o = (key) => t(`portal.events.details.overview.${key}`);
  const [downloading, setDownloading] = useState(false);

  const counts = countAnswers(guests);
  const perLight = guestsPerLight(counts.total);
  const { expected } = headcount(guests);

  /** Invitation générique en PDF, fidèle au modèle (route invitation/pdf). */
  async function downloadPdf() {
    setDownloading(true);
    try {
      await downloadFile(`/dashboard/events/${event.id}/invitation/pdf`, "invitation.pdf");
    } catch {
      toast.error(t("common.pdf_error"));
    } finally {
      setDownloading(false);
    }
  }

  const details = [
    { key: "description", label: t("portal.events.form.description"), value: event.description },
    { key: "dress", label: t("portal.events.form.dress_code"), value: event.dressCode },
    { key: "message", label: t("portal.events.form.message"), value: event.customMessage },
  ].filter(({ value }) => value);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:items-start">
      <section
        aria-labelledby="overview-answers"
        className="surface lit grid gap-8 p-6 [--lit-x:50%] [--lit-y:36%] sm:p-9"
      >
        <h2 id="overview-answers" className="text-base text-ink-50">
          {o("stats_title")}
        </h2>
        <div>
          <EventLotus guests={guests} counts={counts} className="mx-auto max-w-md" />
          <p className="mt-5 text-center text-xs text-ink-400">
            {counts.total === 0
              ? t("dashboard.lotus_empty")
              : perLight > 1
                ? t("dashboard.lotus_many").replace("{count}", String(perLight))
                : t("dashboard.lotus_one")}
          </p>
        </div>
        <RsvpFigures counts={counts} t={t} className="border-t border-ink-700 pt-7" />
        {expected > 0 && (
          <p className="text-sm text-pretty text-ink-300">
            {o("expected").replace("{count}", String(expected))}
          </p>
        )}
      </section>

      <Panel title={o("active_template")} className="lg:row-span-2">
        {event.invitationTemplate ? (
          <div className="p-5 sm:p-6">
            <div className="relative mx-auto aspect-3/4 w-full max-w-[18rem] overflow-hidden rounded-sm bg-ink-900 shadow-elevation-3">
              <InvitationPreview
                template={event.invitationTemplate}
                event={sampleEvent}
                guestName={t("common.sample_guest")}
                readOnly
              />
            </div>
            <Button
              variant="outline"
              className="mt-6 w-full"
              onClick={downloadPdf}
              disabled={downloading}
            >
              {downloading ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <FileDown aria-hidden="true" />
              )}
              {t(
                downloading
                  ? "portal.events.details.actions.downloading_pdf"
                  : "portal.events.details.actions.download_pdf",
              )}
            </Button>
          </div>
        ) : (
          <EmptyState
            title={t("portal.events.edit.no_preview")}
            action={
              can["event.design"] && (
                <Button asChild variant="outline">
                  <Link href={`/dashboard/events/${event.id}/template`}>
                    {t("portal.events.edit.select_template")}
                  </Link>
                </Button>
              )
            }
          />
        )}
      </Panel>

      <Panel title={o("summary")}>
        {details.length > 0 ? (
          <dl className="divide-y divide-ink-700 px-5 sm:px-6">
            {details.map(({ key, label, value }) => (
              <div key={key} className="py-5">
                <dt className="text-sm text-ink-400">{label}</dt>
                <dd className="mt-1.5 leading-relaxed whitespace-pre-line text-ink-100">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="px-5 py-6 text-sm text-ink-300 sm:px-6">{o("no_details")}</p>
        )}
        {/* L'adresse de cette page sert à l'équipe ; le lien à envoyer aux
            invités, quand il est ouvert, a son propre bouton. */}
        <div className="flex flex-wrap gap-2 border-t border-ink-700 px-5 py-4 sm:px-6">
          {can["guest.link"] && publicLink?.enabled && publicLink.url && (
            <CopyButton size="sm" text={publicLink.url} label={o("copy_public_link")} />
          )}
          <CopyButton
            size="sm"
            variant="ghost"
            text={() => `${window.location.origin}/dashboard/events/${event.id}`}
            label={o("copy_link")}
          />
        </div>
      </Panel>
    </div>
  );
}
