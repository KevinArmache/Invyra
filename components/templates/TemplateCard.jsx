"use client";

import { Star } from "lucide-react";

import TemplateThumbnail from "@/components/invitation/TemplateThumbnail";
import { StatusBadge } from "@/components/shell/primitives";
import PaperThumbnail from "@/components/templates/PaperThumbnail";
import ShareTemplateButton from "@/components/templates/ShareTemplateButton";
import { useTranslation } from "@/lib/i18n/Context";
import { publicTemplatePath } from "@/lib/catalog/mediums";
import { dotted } from "@/lib/i18n/typography";
import { isPublished } from "@/lib/templates/gallery";
import { SAMPLE_EVENT } from "@/lib/templates/sample-event";

/** « Choisi 12 fois » : pour combien d'événements un modèle a servi. */
function usageLabel(count, t) {
  if (!count) return t("portal.templates.list.used_never");
  if (count === 1) return t("portal.templates.list.used_once");
  return t("portal.templates.list.used_times").replace("{count}", String(count));
}

/** Forme de la vignette : une carte de visite est couchée, un écran debout. */
const SHAPES = { digital: "aspect-3/4", print: "aspect-square", card: "aspect-4/3" };

/**
 * Un modèle de la galerie : l'invitation à l'échelle réduite, qui ouvre
 * l'aperçu, puis ce qu'il faut savoir d'elle. Ses trois rangées (vignette,
 * nom, état) sont celles de la grille : d'une carte à l'autre, tout part de la
 * même hauteur.
 *
 * @param {React.ReactNode} props.menu  actions, voir TemplateMenu
 * @param {(template: object) => void} props.onPreview
 */
export default function TemplateCard({ template, medium, menu, onPreview }) {
  const { t } = useTranslation();
  const published = isPublished(template);
  const isPaper = medium !== "digital";

  const facts = dotted([
    template.category && t(`common.categories.${template.category}`),
    !isPaper && usageLabel(template._count?.eventCopies, t),
  ]);

  return (
    <article className="group row-span-3 grid grid-rows-subgrid p-1">
      <button
        type="button"
        onClick={() => onPreview(template)}
        aria-label={t("portal.templates.list.preview_of").replace("{name}", template.name)}
        className={`relative block w-full cursor-pointer overflow-hidden bg-ink-950 outline-2 outline-offset-4 outline-transparent transition-[outline-color] duration-150 group-hover:outline-ink-500 focus-visible:outline-flame ${SHAPES[medium]}`}
      >
        {/* Le modèle est rendu à l'échelle réduite, figé, et seulement quand
            la carte approche de l'écran. */}
        {isPaper ? (
          <PaperThumbnail template={template} medium={medium} />
        ) : (
          <TemplateThumbnail
            template={template.config}
            event={{ ...SAMPLE_EVENT, title: template.name }}
            title={template.name}
          />
        )}
      </button>

      <div className="mt-4 flex items-start justify-between gap-1">
        <div className="min-w-0 pt-1">
          <h2 className="truncate text-[0.9375rem] text-ink-50" title={template.name}>
            {template.name}
          </h2>
          {facts && (
            <p className="mt-0.5 text-[0.8125rem] leading-snug text-ink-400">{facts}</p>
          )}
        </div>
        <div className="-mr-2 flex shrink-0">
          {published && (
            <ShareTemplateButton
              template={template}
              path={publicTemplatePath(medium, template.id)}
              className="max-sm:hidden"
            />
          )}
          {menu}
        </div>
      </div>

      <div className="flex flex-wrap content-start items-center gap-x-4 gap-y-1 pt-3">
        <StatusBadge
          status={template.status ?? "draft"}
          label={t(`portal.templates.list.status_${template.status ?? "draft"}_badge`)}
        />
        {template.featured && (
          <span className="inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-300">
            <Star className="size-3.5 fill-flame text-flame" aria-hidden="true" />
            {t("portal.templates.list.featured_badge")}
          </span>
        )}
      </div>
    </article>
  );
}
