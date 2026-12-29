"use client";

import { useState } from "react";
import Link from "next/link";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { GUEST_ICONS } from "@/components/invitation/GuestNav";
import { downloadFile } from "@/lib/download";
import { useTranslation } from "@/lib/i18n/Context";
import { guestLinks } from "@/lib/invitation/guest-space";

const item =
  "flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 px-1.5 pt-2 pb-1.5 text-[0.6875rem] font-medium text-ink-100 transition-colors hover:bg-ink-800 hover:text-ink-50 focus-visible:-outline-offset-2 disabled:cursor-wait sm:flex-row sm:gap-2 sm:px-4 sm:py-3 sm:text-[0.8125rem]";

/**
 * Les pages de l'invité, par-dessus son invitation, et l'invitation en PDF à
 * son nom (app/invite/[token]/pdf).
 *
 * En bas à gauche : le coin droit est celui du bouton de la musique
 * (lib/invitation/opening.js). Nos couleurs de nuit, sans rien reprendre du
 * modèle, pour rester lisible sur tous.
 */
export default function GuestDock({ token, space }) {
  const { t } = useTranslation();
  const [downloading, setDownloading] = useState(false);
  const links = guestLinks(token, space).filter(({ key }) => key !== "invitation");

  async function downloadPdf() {
    setDownloading(true);
    try {
      await downloadFile(`/invite/${token}/pdf`, "invitation.pdf");
    } catch {
      toast.error(t("common.pdf_error"));
    } finally {
      setDownloading(false);
    }
  }

  const PdfIcon = downloading ? Loader2 : FileDown;

  return (
    <nav
      aria-label={t("invite.nav.label")}
      className="animate-arrive fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-3 z-10 max-w-[calc(100vw-5.5rem)] overflow-hidden rounded-md border border-ink-600 bg-ink-950/92 shadow-elevation-2 sm:bottom-5 sm:left-5"
    >
      <ul className="flex divide-x divide-ink-700">
        {links.map(({ key, href }) => {
          const Icon = GUEST_ICONS[key];
          return (
            <li key={key} className="flex min-w-0 max-sm:w-[4.1rem]">
              <Link href={href} className={item}>
                <Icon className="size-5 shrink-0 text-flame sm:size-4" strokeWidth={1.5} aria-hidden="true" />
                <span className="max-w-full truncate">{t(`invite.nav.${key}`)}</span>
              </Link>
            </li>
          );
        })}
        <li className="flex min-w-0 max-sm:w-[4.1rem]">
          <button
            type="button"
            onClick={downloadPdf}
            disabled={downloading}
            aria-label={t("invite.nav.pdf_label")}
            className={item}
          >
            <PdfIcon
              className={`size-5 shrink-0 text-flame sm:size-4 ${downloading ? "animate-spin" : ""}`}
              strokeWidth={1.5}
              aria-hidden="true"
            />
            PDF
          </button>
        </li>
      </ul>
      <span aria-live="polite" className="sr-only">
        {downloading ? t("invite.nav.pdf_loading") : ""}
      </span>
    </nav>
  );
}
