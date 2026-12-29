"use client";

import dynamic from "next/dynamic";

import { CopyButton } from "@/components/common/CopyLink";
import { moveWithArrows } from "@/lib/arrow-keys";
import { PALETTE } from "@/lib/brand/palette";
import { useTranslation } from "@/lib/i18n/Context";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

/** Monaco attend ses couleurs sans « # » dans les règles, avec dans le reste. */
const token = (name, color, style) => ({
  token: name,
  foreground: color.slice(1),
  ...(style && { fontStyle: style }),
});

/** Thème de l'éditeur, aux couleurs de nos surfaces (vs-dark est bleuté). */
const THEME = {
  base: "vs-dark",
  inherit: true,
  rules: [
    token("comment", PALETTE.night400, "italic"),
    token("string", PALETTE.flameBright),
    token("keyword", PALETTE.flame),
    token("number", PALETTE.positive),
    token("tag", PALETTE.flame),
    token("attribute.name", PALETTE.night300),
    token("attribute.value", PALETTE.flameBright),
    token("delimiter", PALETTE.night300),
  ],
  colors: {
    "editor.background": PALETTE.night850,
    "editor.foreground": PALETTE.night100,
    "editorLineNumber.foreground": PALETTE.night400,
    "editorLineNumber.activeForeground": PALETTE.flame,
    "editor.selectionBackground": `${PALETTE.flame}33`,
    "editor.lineHighlightBackground": PALETTE.night800,
    "editorCursor.foreground": PALETTE.flame,
    "editorIndentGuide.background1": PALETTE.night700,
    "editorIndentGuide.activeBackground1": PALETTE.night600,
  },
};

const OPTIONS = {
  minimap: { enabled: false },
  fontSize: 12.5,
  fontFamily: "var(--font-geist-mono), ui-monospace, Menlo, Consolas, monospace",
  scrollBeyondLastLine: false,
  wordWrap: "on",
  tabSize: 2,
  automaticLayout: true,
  padding: { top: 12, bottom: 12 },
  smoothScrolling: true,
};

/**
 * Éditeur de code à plusieurs fichiers : un onglet par fichier, la copie, et
 * Monaco en dessous. Il remplit la hauteur disponible, sans descendre sous
 * 20rem ; Monaco est en absolu dedans, sa hauteur ne dépend donc pas de celle,
 * parfois indéfinie, des conteneurs parents.
 *
 * @param {Array<{ key: string, label: string, language: string }>} props.files
 * @param {string} props.active  fichier ouvert
 * @param {(key: string) => void} props.onActiveChange
 * @param {string} [props.scope]  distingue deux jeux de fichiers aux mêmes
 *   clés : l'éditeur repart d'un historique d'annulation vierge
 */
export default function CodeFrame({
  label,
  files,
  active,
  onActiveChange,
  value,
  onChange,
  scope = "",
}) {
  const { t } = useTranslation();
  const file = files.find(({ key }) => key === active) ?? files[0];

  return (
    <div className="surface flex min-h-[20rem] flex-1 flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-ink-700 pr-1.5">
        <div
          role="tablist"
          aria-label={label}
          onKeyDown={moveWithArrows}
          className="no-scrollbar flex min-w-0 overflow-x-auto"
        >
          {files.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={item.key === file.key}
              tabIndex={item.key === file.key ? 0 : -1}
              onClick={() => onActiveChange(item.key)}
              className="h-11 shrink-0 cursor-pointer border-r border-ink-700 px-4 font-mono text-xs text-ink-400 transition-colors hover:text-ink-50 focus-visible:-outline-offset-2 aria-selected:bg-ink-800 aria-selected:text-flame"
            >
              {item.label}
            </button>
          ))}
        </div>
        <CopyButton size="sm" variant="ghost" text={() => value} />
      </div>

      <div className="relative min-h-0 flex-1">
        <div className="absolute inset-0">
          <MonacoEditor
            key={`${scope}-${file.key}`}
            height="100%"
            language={file.language}
            value={value}
            onChange={(next) => onChange(next ?? "")}
            beforeMount={(monaco) => monaco.editor.defineTheme("invyra", THEME)}
            theme="invyra"
            options={{ ...OPTIONS, ariaLabel: file.label }}
            loading={<p className="text-xs text-ink-400">{t("portal.editor.code.loading")}</p>}
          />
        </div>
      </div>
    </div>
  );
}
