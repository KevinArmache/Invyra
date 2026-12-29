"use client";

import PaperFace from "@/components/stationery/PaperFace";
import { mainPiece } from "@/lib/print/config";
import { useTranslation } from "@/lib/i18n/Context";

/** Les modèles papier en une rangée, déjà remplis avec l'événement. */
export default function PaperPicker({ templates, event, selectedId, onSelect }) {
  const { t } = useTranslation();

  return (
    <ul
      aria-label={t("portal.events.details.stationery.choose")}
      className="flex gap-5 overflow-x-auto px-5 pt-5 pb-6 sm:px-6"
    >
      {templates.map((template) => {
        const { format } = mainPiece(template.config);
        const selected = template.id === selectedId;
        return (
          <li key={template.id} className="w-28 shrink-0 sm:w-32">
            <button
              type="button"
              onClick={() => onSelect(template.id)}
              aria-pressed={selected}
              className="group block w-full cursor-pointer text-left"
            >
              <span
                className={`block overflow-hidden outline-2 outline-offset-4 transition-[outline-color] duration-150 ${
                  selected ? "outline-flame" : "outline-transparent group-hover:outline-ink-500"
                }`}
              >
                {format && (
                  <PaperFace
                    config={template.config}
                    face={format.faces[0]}
                    event={event}
                    animated={false}
                    title={template.name}
                  />
                )}
              </span>
              <span
                className={`mt-3.5 block truncate text-sm ${selected ? "text-ink-50" : "text-ink-300"}`}
              >
                {template.name}
              </span>
              {format && (
                <span className="block truncate text-xs text-ink-400">
                  {t(`stationery.formats.${format.id}`)}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
