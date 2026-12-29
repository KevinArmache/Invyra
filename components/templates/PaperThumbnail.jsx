"use client";

import { useMemo } from "react";

import PaperFace from "@/components/stationery/PaperFace";
import { SAMPLE_CARD_EVENT } from "@/lib/cards/sample";
import { mainPiece, normalizePrintConfig } from "@/lib/print/config";
import { samplePrintEvent } from "@/lib/print/sample";

/** Hauteur de la vignette rapportée à sa largeur (voir TemplateCard). */
const FRAMES = { print: 1, card: 3 / 4 };

/** Part de la largeur occupée par la carte, pour qu'elle tienne en entier. */
function cardWidth({ trim }, medium) {
  const ratio = trim.height / trim.width;
  return `${Math.min(80, (82 * FRAMES[medium]) / ratio)}%`;
}

/**
 * Vignette d'un modèle papier (invitation ou carte de visite) : sa face
 * principale posée sous la lampe, à l'échelle de la carte. Remplit son parent.
 */
export default function PaperThumbnail({ template, medium }) {
  const config = useMemo(() => normalizePrintConfig(template.config), [template.config]);
  const event = useMemo(
    () => (medium === "card" ? SAMPLE_CARD_EVENT : samplePrintEvent(template.category)),
    [medium, template.category],
  );
  const { format } = mainPiece(config);
  if (!format) return null;

  return (
    <div className="lit absolute inset-0 flex items-center justify-center bg-ink-950 [--lit-x:50%] [--lit-y:35%]">
      <div
        className="overflow-hidden rounded-[2px] shadow-elevation-2 transition-transform duration-300 ease-(--ease-out) group-hover:-translate-y-1"
        style={{ width: cardWidth(format, medium) }}
      >
        <PaperFace
          config={config}
          face={format.faces[0]}
          event={event}
          animated={false}
          title={template.name}
        />
      </div>
    </div>
  );
}
