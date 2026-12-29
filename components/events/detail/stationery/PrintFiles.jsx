"use client";

import { FileDown, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getFinish } from "@/lib/print/options";
import { useTranslation } from "@/lib/i18n/Context";

/** Mises en page proposées à l'imprimeur : la carte seule, puis les planches. */
const LAYOUTS = ["single", "a3", "sra3", "a4"];

/**
 * Fichiers HD de l'imprimeur. Une série nominative se découpe en parties (voir
 * la route events/[id]/stationery) : chacune a sa rangée.
 *
 * @param {number} props.parts  parties de la série
 * @param {(key: string, query: string) => void} props.onDownload
 * @param {string | null} props.downloading  clé du fichier en préparation
 */
export default function PrintFiles({ config, parts, onDownload, downloading }) {
  const { t } = useTranslation();
  const s = (key) => t(`stationery.${key}`);
  const layers = [
    ...new Set((config.finishes ?? []).map((id) => getFinish(id)?.layer).filter(Boolean)),
  ];

  const file = (key, label, query) => (
    <Button
      key={key}
      size="sm"
      variant="outline"
      onClick={() => onDownload(key, query)}
      disabled={downloading !== null}
    >
      {downloading === key ? (
        <Loader2 className="animate-spin" aria-hidden="true" />
      ) : (
        <FileDown aria-hidden="true" />
      )}
      {label}
    </Button>
  );

  return (
    <div className="grid gap-5 p-5 sm:p-6">
      {Array.from({ length: parts }, (_, index) => index + 1).map((part) => (
        <div key={part} className="flex flex-wrap items-center gap-2">
          {parts > 1 && (
            <span data-numeric className="w-16 text-sm text-ink-400">
              {part} / {parts}
            </span>
          )}
          {LAYOUTS.map((layout) =>
            file(
              `${layout}-${part}`,
              s(`files.print_${layout}`),
              `mode=print&layout=${layout}&part=${part}`,
            ),
          )}
        </div>
      ))}
      {layers.length > 0 && (
        <div className="flex flex-wrap gap-2 border-t border-ink-700 pt-5">
          {layers.map((layer) =>
            file(
              `layer-${layer}`,
              s(`files.layer_${layer}`),
              `mode=print&layout=single&layer=${layer}`,
            ),
          )}
        </div>
      )}
    </div>
  );
}
