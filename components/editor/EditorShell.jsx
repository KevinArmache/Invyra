"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { BackLink } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { tabClasses, tabsListClasses } from "@/components/ui/tab-classes";
import { moveWithArrows } from "@/lib/arrow-keys";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Cadre des éditeurs : une barre (retour, titre, réglages, enregistrer), le
 * travail à gauche, l'aperçu à droite.
 *
 * Sur grand écran, la page tient dans la hauteur visible (100dvh moins les
 * marges de DashboardShell, en partie reprises) : l'éditeur de code et
 * l'aperçu ont ainsi une hauteur définie à remplir. En dessous de `lg`, les
 * deux ne tiennent pas côte à côte : l'aperçu devient un onglet de plus.
 *
 * @param {{ href: string, label: string }} props.back
 * @param {React.ReactNode} [props.description]
 * @param {React.ReactNode} [props.fields]  réglages, dans la barre
 * @param {Array<{ key: string, label: string, wide?: boolean }>} props.panes
 *   volets de travail ; un volet large prend toute la place de l'aperçu
 * @param {string} props.pane  volet ouvert
 * @param {(key: string) => void} props.onPaneChange
 * @param {React.ReactNode} props.children  contenu du volet ouvert
 * @param {React.ReactNode} [props.preview]
 * @param {() => void} props.onSave
 */
export default function EditorShell({
  back,
  title,
  description,
  fields,
  panes,
  pane,
  onPaneChange,
  children,
  preview,
  saveLabel,
  saving,
  canSave = true,
  onSave,
}) {
  const { t } = useTranslation();
  // Ne compte qu'en dessous de `lg` : au-dessus, l'aperçu est toujours là.
  const [previewOpen, setPreviewOpen] = useState(false);
  const showPreview = previewOpen && Boolean(preview);
  const wide = !preview || panes.find(({ key }) => key === pane)?.wide;

  const tab = (selected) => ({
    type: "button",
    role: "tab",
    "aria-selected": selected,
    tabIndex: selected ? 0 : -1,
    "data-state": selected ? "active" : "inactive",
  });

  return (
    <div className="flex flex-col lg:-mt-6 lg:-mb-10 lg:h-[calc(100dvh-3rem)]">
      <header className="mb-6 flex flex-col gap-x-8 gap-y-5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div className={description ? "min-w-0 sm:flex-1" : "min-w-0"}>
          <BackLink href={back.href}>{back.label}</BackLink>
          <h1 className="display-4 text-ink-50">{title}</h1>
          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-pretty text-ink-300">
              {description}
            </p>
          )}
        </div>
        <div
          className={`flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end ${
            fields ? "sm:max-lg:w-full" : ""
          }`}
        >
          {fields}
          <Button onClick={onSave} disabled={saving || !canSave}>
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
            {saving ? t("portal.templates.editor.saving") : saveLabel}
          </Button>
        </div>
      </header>

      <div
        className={`grid min-h-0 flex-1 gap-x-6 ${
          wide
            ? ""
            : "lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,31rem)_minmax(0,1fr)]"
        }`}
      >
        <div className="flex min-h-0 min-w-0 flex-col">
          <div
            role="tablist"
            aria-label={title}
            onKeyDown={moveWithArrows}
            className={`${tabsListClasses} mb-5 shrink-0 ${panes.length < 2 ? "lg:hidden" : ""}`}
          >
            {panes.map(({ key, label }) => (
              <button
                key={key}
                {...tab(key === pane && !showPreview)}
                className={tabClasses}
                onClick={() => {
                  setPreviewOpen(false);
                  onPaneChange?.(key);
                }}
              >
                {label}
              </button>
            ))}
            {preview && (
              <button
                {...tab(showPreview)}
                className={`${tabClasses} lg:hidden`}
                onClick={() => setPreviewOpen(true)}
              >
                {t("portal.templates.editor.mode_preview")}
              </button>
            )}
          </div>
          <div
            className={`flex min-h-[32rem] min-w-0 flex-1 flex-col lg:min-h-0 ${
              showPreview ? "max-lg:hidden" : ""
            }`}
          >
            {children}
          </div>
        </div>

        {preview && (
          <div
            className={`surface lit flex h-[min(80dvh,46rem)] items-center justify-center p-3 [--lit-x:50%] [--lit-y:30%] sm:p-6 lg:h-auto lg:min-h-0 ${
              showPreview ? "" : "max-lg:hidden"
            } ${wide ? "lg:hidden" : ""}`}
          >
            {preview}
          </div>
        )}
      </div>
    </div>
  );
}

/** L'invitation telle qu'elle s'ouvre chez l'invité, posée dans l'aperçu. */
export function PreviewSheet({ children }) {
  return (
    <div className="relative aspect-3/4 h-full max-h-full w-full max-w-[35rem] overflow-hidden rounded-sm bg-ink-950 shadow-elevation-3">
      {children}
    </div>
  );
}
