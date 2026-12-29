"use client";

import Choices from "@/components/common/Choices";
import { availablePapers } from "@/lib/print/options";
import { useTranslation } from "@/lib/i18n/Context";

/** Choix du papier : sa teinte, son nom et son grammage. */
export default function PaperChoice({ value, onChange }) {
  const { t } = useTranslation();
  const s = (key) => t(`stationery.${key}`);

  return (
    <div>
      <Choices
        label={s("paper_label")}
        value={value}
        onChange={onChange}
        options={availablePapers().map((paper) => ({
          value: paper.id,
          label: s(`papers.${paper.id}.name`),
          count: `${paper.weight} g`,
          mark: (
            <span
              aria-hidden="true"
              className="size-3.5 rounded-[1px] shadow-elevation-1"
              style={{ background: paper.tint }}
            />
          ),
        }))}
      />
      <p className="mt-3 text-sm text-pretty text-ink-400" aria-live="polite">
        {s(`papers.${value}.desc`)}
      </p>
    </div>
  );
}
