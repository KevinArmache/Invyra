"use client";

import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/download";
import { useTranslation } from "@/lib/i18n/Context";

const FILES = [
  { key: "proof", query: "mode=proof" },
  { key: "print_single", query: "mode=print&layout=single" },
  { key: "print_a4", query: "mode=print&layout=a4" },
  { key: "print_sra3", query: "mode=print&layout=sra3" },
];
const FOIL = { key: "layer_foil", query: "mode=print&layout=sra3&layer=foil" };

/**
 * Fichiers d'imprimerie de la carte affichée, logo et photo compris. Pour le
 * droit « stationery.files » (vérifié aussi par la route).
 *
 * @param {boolean} props.foil  la carte porte une dorure
 * @param {{ card: object, logo: string, photo: string }} props.content
 */
export default function CardFiles({ templateId, foil, content }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(null);

  async function download({ key, query }) {
    setBusy(key);
    try {
      await downloadFile(`/dashboard/templates/${templateId}/print?${query}`, `${key}.pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
    } catch {
      toast.error(t("common.pdf_error"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="card-files" className="border-t border-ink-700 pt-7">
      <h2 id="card-files" className="font-semibold text-ink-50">
        {t("business_cards.admin_files_title")}
      </h2>
      <p className="mt-1 text-sm text-ink-400">{t("business_cards.admin_files_desc")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {[...FILES, ...(foil ? [FOIL] : [])].map((file) => (
          <Button
            key={file.key}
            type="button"
            size="sm"
            variant="outline"
            onClick={() => download(file)}
            disabled={busy !== null}
          >
            {busy === file.key ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <FileDown aria-hidden="true" />
            )}
            {t(`stationery.files.${file.key}`)}
          </Button>
        ))}
      </div>
    </section>
  );
}
