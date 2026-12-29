"use client";

import { useState } from "react";

import TemplateThumbnail from "@/components/invitation/TemplateThumbnail";
import { EmptyState } from "@/components/shell/primitives";
import CategoryFilter from "@/components/templates/CategoryFilter";
import { SAMPLE_EVENT } from "@/lib/templates/sample-event";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Choix d'un modèle parmi ceux de la galerie, à la création d'un événement et
 * dans l'éditeur de son invitation. La grille suit la largeur de son
 * emplacement, pas celle de l'écran. Le filtre est local : tous les modèles
 * visibles sont déjà là.
 *
 * @param {(id: string, config: object) => void} props.onSelect
 */
export default function TemplateGallery({ templates, selectedId, onSelect }) {
  const { t } = useTranslation();
  const [category, setCategory] = useState("");

  if (!templates?.length) {
    return (
      <EmptyState
        title={t("portal.events.new.no_templates")}
        description={t("portal.templates.list.no_templates_desc")}
      />
    );
  }

  const visible = category
    ? templates.filter((template) => template.category === category)
    : templates;

  return (
    <div className="@container grid gap-6">
      <CategoryFilter
        available={templates.map((template) => template.category)}
        value={category}
        onChange={setCategory}
      />

      <ul className="grid grid-cols-2 gap-x-4 gap-y-7 @lg:grid-cols-3 @lg:gap-x-6 @4xl:grid-cols-4">
        {visible.map((template) => {
          const selected = selectedId === template.id;
          return (
            // La marge laisse la place au contour du modèle retenu.
            <li key={template.id} className="p-1">
              <button
                type="button"
                onClick={() => onSelect(template.id, template.config)}
                aria-pressed={selected}
                className="group block w-full cursor-pointer text-left"
              >
                <span
                  className={`relative block aspect-3/4 overflow-hidden bg-ink-950 outline-2 outline-offset-4 transition-[outline-color] duration-150 ${
                    selected ? "outline-flame" : "outline-transparent group-hover:outline-ink-500"
                  }`}
                >
                  <TemplateThumbnail
                    template={template.config}
                    event={SAMPLE_EVENT}
                    title={template.name}
                  />
                </span>
                <span
                  className={`mt-4 block truncate text-sm font-medium ${
                    selected ? "text-flame" : "text-ink-100"
                  }`}
                >
                  {template.name}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
