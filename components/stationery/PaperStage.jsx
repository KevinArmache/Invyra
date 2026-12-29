"use client";

import { useState } from "react";
import { BookOpen, RotateCcw } from "lucide-react";

import PaperCard from "@/components/stationery/PaperCard";
import { Button } from "@/components/ui/button";
import { mainPiece } from "@/lib/print/config";
import { useTranslation } from "@/lib/i18n/Context";

/** Largeur de la maquette : une carte ouverte ou couchée en demande plus. */
function stageWidth(format) {
  if (format.mockup === "book") return "max-w-[40rem]";
  if (format.mockup === "tent" || format.trim.width > format.trim.height) return "max-w-[32rem]";
  return "max-w-[21rem]";
}

/**
 * Une carte papier posée sous la lampe : on l'ouvre, on la retourne, elle suit
 * le pointeur. Pour repartir de la couverture quand le modèle change, donner
 * le modèle en `key`.
 *
 * @param {React.ReactNode} [props.children]  boutons ajoutés à la suite
 * Les autres propriétés sont celles de PaperCard.
 */
export default function PaperStage({ config, paper, children, className = "", ...card }) {
  const { t } = useTranslation();
  // "front", "open" (pliée seulement) ou "back" : jamais deux à la fois.
  const [side, setSide] = useState("front");
  const { format } = mainPiece(config);
  if (!format) return null;

  const toggle = (value) => setSide((current) => (current === value ? "front" : value));

  return (
    <div className={`lit flex flex-col [--lit-x:50%] [--lit-y:42%] ${className}`}>
      <div className="flex flex-1 items-center px-[8%] py-[9%] sm:py-[7%]">
        <div className={`mx-auto w-full ${stageWidth(format)}`}>
          <PaperCard
            config={config}
            paper={paper ?? config.paper}
            open={side === "open"}
            flipped={side === "back"}
            interactive
            lazy={false}
            {...card}
          />
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2 px-4 pb-6">
        {format.fold && (
          <Button size="sm" variant="outline" onClick={() => toggle("open")}>
            <BookOpen aria-hidden="true" />
            {t(side === "open" ? "stationery.close_card" : "stationery.open_card")}
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={() => toggle("back")}
          aria-pressed={side === "back"}
        >
          <RotateCcw aria-hidden="true" />
          {t("stationery.flip_card")}
        </Button>
        {children}
      </div>
    </div>
  );
}
