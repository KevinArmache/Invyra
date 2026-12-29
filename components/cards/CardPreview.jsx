"use client";

import { useState } from "react";

import Choices from "@/components/common/Choices";
import PaperCard from "@/components/stationery/PaperCard";
import { useTranslation } from "@/lib/i18n/Context";
import { mainPiece } from "@/lib/print/config";

/**
 * La carte de visite sous la lampe, recto ou verso. Elle reste en vue le long
 * du formulaire, sa taille suivant la hauteur de l'écran. Sur téléphone, elle
 * laisse la place au champ qu'on remplit : le clavier couvre déjà la moitié de
 * l'écran (classes posées par BusinessCardStudio).
 *
 * Les propriétés sont celles de PaperCard.
 */
export default function CardPreview({ config, className = "", ...card }) {
  const { t } = useTranslation();
  const [side, setSide] = useState("front");
  const { trim } = mainPiece(config).format;

  return (
    <div className={`lit bg-ink-950 [--lit-x:50%] [--lit-y:42%] ${className}`}>
      <div className="px-[7%] pt-5 lg:flex lg:flex-1 lg:items-center lg:pt-10">
        <div
          className="mx-auto w-[min(100%,calc(23svh*var(--ratio)))] lg:w-[min(100%,calc(46svh*var(--ratio)),34rem)]"
          style={{ "--ratio": trim.width / trim.height }}
        >
          <PaperCard
            config={config}
            flipped={side === "back"}
            interactive
            lazy={false}
            rounded={config.finishes.includes("rounded-corners")}
            {...card}
          />
        </div>
      </div>
      <Choices
        label={t("stationery.faces_label")}
        value={side}
        onChange={setSide}
        options={["front", "back"].map((face) => ({
          value: face,
          label: t(`stationery.faces.${face}`),
        }))}
        className="justify-center py-4 lg:py-8"
      />
    </div>
  );
}
