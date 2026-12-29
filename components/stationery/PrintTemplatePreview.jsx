"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { useCardQr } from "@/components/cards/useCardQr";
import PaperFace from "@/components/stationery/PaperFace";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SAMPLE_CARD, SAMPLE_CARD_EVENT } from "@/lib/cards/sample";
import { downloadFile } from "@/lib/download";
import { useTranslation } from "@/lib/i18n/Context";
import { mainPiece, normalizePrintConfig } from "@/lib/print/config";
import { formatDimensions } from "@/lib/print/formats";
import { getFinish } from "@/lib/print/options";
import { samplePrintEvent } from "@/lib/print/sample";
import { publicTemplatePath } from "@/lib/catalog/mediums";

/** Fichiers de l'imprimeur : bon à tirer, carte seule, planches, calques. */
function printFiles(config) {
  const layers = [
    ...new Set((config?.finishes ?? []).map((id) => getFinish(id)?.layer).filter(Boolean)),
  ];
  return [
    { key: "proof", query: "mode=proof" },
    { key: "print_single", query: "mode=print&layout=single" },
    { key: "print_a4", query: "mode=print&layout=a4" },
    { key: "print_a3", query: "mode=print&layout=a3" },
    { key: "print_sra3", query: "mode=print&layout=sra3" },
    ...layers.map((layer) => ({
      key: `layer_${layer}`,
      query: `mode=print&layout=single&layer=${layer}`,
    })),
  ];
}

/**
 * Aperçu d'un modèle papier (invitation ou carte de visite) dans la galerie :
 * toutes ses faces, puis les fichiers de l'imprimeur (route
 * /dashboard/templates/[id]/print).
 *
 * @param {object | null} props.template  modèle ouvert, ou null (fermé)
 * @param {"print"|"card"} [props.medium]
 * @param {boolean} [props.canShare]  le modèle a une page publique
 * @param {boolean} [props.canDownloadFiles]  droit « stationery.files »
 */
export default function PrintTemplatePreview({
  template,
  medium = "print",
  onOpenChange,
  canShare = false,
  canDownloadFiles = false,
}) {
  const { t } = useTranslation();
  const s = (key) => t(`stationery.${key}`);
  const isCard = medium === "card";
  const [downloading, setDownloading] = useState(null);
  const config = useMemo(() => normalizePrintConfig(template?.config), [template]);
  const event = useMemo(
    () => (isCard ? SAMPLE_CARD_EVENT : samplePrintEvent(template?.category)),
    [isCard, template],
  );
  const qr = useCardQr(isCard && template ? SAMPLE_CARD : null);
  const { format } = mainPiece(config);

  async function download({ key, query }) {
    setDownloading(key);
    try {
      await downloadFile(`/dashboard/templates/${template.id}/print?${query}`, `${key}.pdf`);
    } catch {
      toast.error(t("common.pdf_error"));
    } finally {
      setDownloading(null);
    }
  }

  return (
    <Dialog open={Boolean(template)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{template?.name}</DialogTitle>
          {format && (
            <DialogDescription>
              {s(`formats.${format.id}`)},{" "}
              <span data-numeric>{formatDimensions(format.trim)}</span>
            </DialogDescription>
          )}
        </DialogHeader>

        {format && (
          <ul className="grid grid-cols-2 gap-x-5 gap-y-6">
            {format.faces.map((face) => (
              <li key={face}>
                <div className="overflow-hidden rounded-[2px] shadow-elevation-2">
                  <PaperFace
                    config={config}
                    face={face}
                    event={event}
                    qr={qr}
                    animated={false}
                    lazy={false}
                  />
                </div>
                <p className="mt-3 text-center text-[0.8125rem] text-ink-300">
                  {s(`faces.${face}`)}
                </p>
              </li>
            ))}
          </ul>
        )}

        {canDownloadFiles && (
          <div className="border-t border-ink-700 pt-5">
            <h3 className="text-sm text-ink-50">{s("files_title")}</h3>
            <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-ink-400">
              {s("files_desc")}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {printFiles(config).map((file) => (
                <Button
                  key={file.key}
                  size="sm"
                  variant="outline"
                  onClick={() => download(file)}
                  disabled={downloading !== null}
                >
                  {downloading === file.key ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <FileDown aria-hidden="true" />
                  )}
                  {s(`files.${file.key}`)}
                </Button>
              ))}
            </div>
          </div>
        )}

        {canShare && template && (
          <Button asChild variant="ghost" size="sm" className="justify-self-start">
            <Link href={publicTemplatePath(medium, template.id)} target="_blank">
              <ExternalLink aria-hidden="true" />
              {t("public_template.open_page")}
            </Link>
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
