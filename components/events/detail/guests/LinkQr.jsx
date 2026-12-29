"use client";

import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { slugify } from "@/lib/pdf/filename";
import { linkQrPngDataUrl, linkQrSvg } from "@/lib/qr-svg";
import { useTranslation } from "@/lib/i18n/Context";

/** Le lien unique en QR code, et son PNG assez grand pour l'impression. */
export default function LinkQr({ url, title }) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.events.details.guests.public_link.${key}`);
  const [svg, setSvg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    linkQrSvg(url).then((next) => {
      if (!cancelled) setSvg(next);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  async function handleDownload() {
    setSaving(true);
    try {
      const anchor = document.createElement("a");
      anchor.href = await linkQrPngDataUrl(url);
      anchor.download = `qr-${slugify(title)}.png`;
      anchor.click();
    } catch {
      toast.error(t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <figure className="flex flex-wrap items-center gap-5 lg:w-48 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-4">
      <span className="block size-32 shrink-0 bg-white p-2 lg:size-48">
        {svg && (
          // eslint-disable-next-line @next/next/no-img-element -- SVG généré sur place (data URI), rien à optimiser
          <img
            src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
            alt={k("qr_alt")}
            width={176}
            height={176}
            className="size-full"
          />
        )}
      </span>
      <figcaption className="grid flex-[1_1_12rem] justify-items-start gap-3 lg:flex-none">
        <span className="text-sm leading-snug text-ink-300">{k("qr_hint")}</span>
        <Button size="sm" variant="outline" onClick={handleDownload} disabled={saving}>
          {saving ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Download aria-hidden="true" />
          )}
          {k("qr_download")}
        </Button>
      </figcaption>
    </figure>
  );
}
