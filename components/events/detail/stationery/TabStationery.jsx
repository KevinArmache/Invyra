"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

import PaperOrder from "@/components/events/detail/stationery/PaperOrder";
import PaperPicker from "@/components/events/detail/stationery/PaperPicker";
import PrintFiles from "@/components/events/detail/stationery/PrintFiles";
import { EmptyState, Panel } from "@/components/shell/primitives";
import PaperStage from "@/components/stationery/PaperStage";
import { downloadFile } from "@/lib/download";
import { invitationPhotos, mainPiece, withPhotos } from "@/lib/print/config";
import { formatDimensions } from "@/lib/print/formats";
import { linkQrSvg } from "@/lib/qr-svg";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";

/** Cartes nominatives par fichier HD (voir la route events/[id]/stationery). */
const PART_SIZE = 100;

/**
 * Onglet « Papier » : choisir une invitation papier, la voir remplie avec
 * les informations et les photos de l'événement, puis télécharger le bon à
 * tirer et demander l'impression. Les fichiers HD de l'imprimeur s'y ajoutent
 * avec le droit « stationery.files ».
 *
 * @param {Array}  props.catalog       modèles papier (config normalisée)
 * @param {object} props.event         informations de l'événement
 * @param {object} [props.invitation]  invitation en ligne (ses photos sont reprises)
 * @param {object} props.publicLink    lien unique (getPublicLink)
 * @param {number} props.guestCount
 * @param {object} props.prices        les tarifs (lib/pricing/prices.js)
 * @param {boolean} props.canDownloadFiles  fichiers HD de l'imprimeur
 */
export default function TabStationery({
  eventId,
  event,
  invitation,
  catalog,
  publicLink,
  guestCount,
  prices,
  canDownloadFiles,
}) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.events.details.stationery.${key}`);
  const s = (key) => t(`stationery.${key}`);
  const [selectedId, setSelectedId] = useState(catalog[0]?.id ?? null);
  const [named, setNamed] = useState(false);
  // Une carte par invité, sans descendre sous la commande minimum.
  const [copies, setCopies] = useState(String(Math.max(guestCount, prices.print.minimum)));
  const [qr, setQr] = useState(null);
  const [downloading, setDownloading] = useState(null);

  const publicUrl = publicLink?.enabled ? publicLink.url : null;
  useEffect(() => {
    if (!publicUrl) return;
    let cancelled = false;
    linkQrSvg(publicUrl).then((svg) => !cancelled && setQr(svg));
    return () => {
      cancelled = true;
    };
  }, [publicUrl]);

  // Les photos de l'invitation en ligne prennent les cadres de chaque modèle.
  const photos = useMemo(() => invitationPhotos(invitation), [invitation]);
  const templates = useMemo(
    () =>
      catalog
        .map((template) => ({ ...template, config: withPhotos(template.config, photos) }))
        .filter(({ config }) => mainPiece(config).format),
    [catalog, photos],
  );
  const selected = templates.find((template) => template.id === selectedId) ?? templates[0];

  if (!selected) {
    return (
      <div className="surface">
        <EmptyState title={k("empty_title")} description={k("empty_desc")} />
      </div>
    );
  }

  const { format } = mainPiece(selected.config);

  /** Bon à tirer ou fichier HD de la carte choisie. */
  async function download(key, query) {
    setDownloading(key);
    try {
      const search = new URLSearchParams({ template: selected.id, ...(named && { named: "1" }) });
      await downloadFile(`/dashboard/events/${eventId}/stationery?${search}&${query}`, `${key}.pdf`);
    } catch {
      toast.error(t("common.pdf_error"));
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="grid gap-7">
      <Panel title={k("title")} description={k("subtitle")}>
        <PaperPicker
          templates={templates}
          event={event}
          selectedId={selected.id}
          onSelect={setSelectedId}
        />
      </Panel>

      <div className="grid gap-7 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start">
        <section
          aria-label={selected.name}
          className="surface overflow-hidden lg:sticky lg:top-8"
        >
          <PaperStage
            key={selected.id}
            config={selected.config}
            event={event}
            guestName={named ? t("common.sample_guest") : ""}
            qr={qr}
            label={s("mockup_label").replace("{name}", selected.name)}
          />
          <p className="border-t border-ink-700 px-5 py-4 text-sm leading-relaxed text-ink-400 sm:px-6">
            {k(photos.length > 0 ? "photos_from_invitation" : "photos_sample")}
          </p>
        </section>

        <Panel
          title={selected.name}
          description={dotted([s(`formats.${format.id}`), formatDimensions(format.trim)])}
          action={
            <Link href={`/stationery/${selected.id}`} target="_blank" className="link text-sm">
              {k("see_template")}
            </Link>
          }
        >
          <PaperOrder
            eventTitle={event.title}
            templateName={selected.name}
            formatName={s(`formats.${format.id}`)}
            guestCount={guestCount}
            hasLink={Boolean(publicUrl)}
            named={named}
            onNamed={setNamed}
            copies={copies}
            onCopies={setCopies}
            prices={prices}
            onProof={() => download("proof", "mode=proof")}
            downloading={downloading}
          />
        </Panel>
      </div>

      {canDownloadFiles && (
        <Panel title={s("files_title")} description={s("files_desc")}>
          <PrintFiles
            config={selected.config}
            parts={named ? Math.max(1, Math.ceil(guestCount / PART_SIZE)) : 1}
            onDownload={download}
            downloading={downloading}
          />
        </Panel>
      )}
    </div>
  );
}
