"use client";

import { formatDimensions, openSize } from "@/lib/print/formats";
import { useTranslation } from "@/lib/i18n/Context";

/** Marge autour du dessin, où dépasse la ligne de pli. */
const MARGIN = 6;

/**
 * Le format d'une carte, dessiné à l'échelle : la carte ouverte à plat et sa
 * ligne de pli, puis ses dimensions.
 */
export default function FormatGuide({ format }) {
  const { t } = useTranslation();
  const open = openSize(format);
  // Le plus grand côté mesure 100 unités.
  const scale = 100 / Math.max(open.width, open.height);
  const width = open.width * scale;
  const height = open.height * scale;
  const { cols, rows } = format.sheets.at(-1);
  const fold = { stroke: "currentColor", strokeWidth: 0.9, strokeDasharray: "2.4 2" };

  return (
    <div className="flex items-center gap-6">
      <svg
        viewBox={`0 0 ${width + MARGIN * 2} ${height + MARGIN * 2}`}
        className="h-20 w-24 shrink-0 text-metal"
        aria-hidden="true"
      >
        <rect
          x={MARGIN}
          y={MARGIN}
          width={width}
          height={height}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        {cols > 1 && (
          <line x1={MARGIN + width / 2} x2={MARGIN + width / 2} y1="2" y2={height + MARGIN * 2 - 2} {...fold} />
        )}
        {rows > 1 && (
          <line y1={MARGIN + height / 2} y2={MARGIN + height / 2} x1="2" x2={width + MARGIN * 2 - 2} {...fold} />
        )}
      </svg>
      <dl data-numeric className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
        <dt className="text-ink-400">
          {t(format.fold ? "stationery.size_closed" : "stationery.size_finished")}
        </dt>
        <dd className="text-ink-100">{formatDimensions(format.trim)}</dd>
        {format.fold && (
          <>
            <dt className="text-ink-400">{t("stationery.size_open")}</dt>
            <dd className="text-ink-100">{formatDimensions(open)}</dd>
          </>
        )}
      </dl>
    </div>
  );
}
