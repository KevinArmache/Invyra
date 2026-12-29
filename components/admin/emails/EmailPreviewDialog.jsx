"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * L'e-mail tel qu'il arrivera, isolé du site : aucun script, et ses liens
 * s'ouvrent dans un onglet.
 *
 * @param {{ subject: string, html: string } | null} props.preview
 */
export default function EmailPreviewDialog({ preview, onClose }) {
  const { t } = useTranslation();
  const c = (key) => t(`portal.campaigns.${key}`);

  return (
    <Dialog open={preview !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{c("preview_title")}</DialogTitle>
          <DialogDescription>{preview?.subject}</DialogDescription>
        </DialogHeader>
        {preview && (
          <iframe
            title={c("preview_title")}
            srcDoc={preview.html}
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            className="h-[65dvh] w-full rounded-md border border-ink-700 bg-ink-950"
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
