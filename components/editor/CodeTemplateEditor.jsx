"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Maximize2, Minimize2, RotateCcw } from "lucide-react";

import Choices from "@/components/common/Choices";
import ConfirmButton from "@/components/common/ConfirmButton";
import CodeFrame from "@/components/editor/CodeFrame";
import OpeningSettings from "@/components/editor/OpeningSettings";
import TemplateVariables from "@/components/editor/TemplateVariables";
import { Button } from "@/components/ui/button";
import { useFullscreen } from "@/hooks/useFullscreen";
import { useTranslation } from "@/lib/i18n/Context";
import { normalizeOpening, openingToCode } from "@/lib/invitation/opening";
import { DEFAULT_CSS, DEFAULT_HTML, DEFAULT_JS } from "@/lib/templates/code-starter";
import { CODE_TYPE, isCodeConfig } from "@/lib/templates/config";

const STARTER = { html: DEFAULT_HTML, css: DEFAULT_CSS, js: DEFAULT_JS };

/** Les trois fichiers de chaque partie, nommés comme dans un vrai projet. */
const FILES = {
  invitation: [
    { key: "html", label: "invitation.html", language: "html" },
    { key: "css", label: "styles.css", language: "css" },
    { key: "js", label: "rsvp.js", language: "javascript" },
  ],
  opening: [
    { key: "html", label: "opening.html", language: "html" },
    { key: "css", label: "opening.css", language: "css" },
    { key: "js", label: "opening.js", language: "javascript" },
  ],
};

/** Le code d'une source, champs manquants vides ; null sans HTML. */
function codeOf(source) {
  if (!source?.html) return null;
  return { html: source.html, css: source.css ?? "", js: source.js ?? "" };
}

/**
 * Éditeur des modèles en code.
 *
 * Deux parties : l'invitation elle-même et son écran d'ouverture, qui se règle
 * par formulaire ou s'écrit à son tour en code à partir de l'ouverture
 * standard (`openingCode`).
 *
 * Plein écran : l'éditeur couvre toute la fenêtre, aperçu à côté sur grand
 * écran. Seules les classes du conteneur changent : Monaco n'est pas remonté,
 * le curseur et l'historique d'annulation sont conservés.
 *
 * @param {React.ReactNode} [props.preview]  aperçu affiché en plein écran
 */
export default function CodeTemplateEditor({ template, onChange, preview }) {
  const { t } = useTranslation();
  const c = (key) => t(`portal.editor.code.${key}`);
  const [scope, setScope] = useState("invitation");
  const [file, setFile] = useState("html");
  const [fullscreen, setFullscreen] = useFullscreen();
  const [showPreview, setShowPreview] = useState(true);

  // Toute invitation a un écran d'ouverture. Son code reste null tant qu'on
  // garde l'ouverture standard.
  const [opening, setOpening] = useState(() => normalizeOpening(template?.opening));
  const [openingCode, setOpeningCode] = useState(() => codeOf(template?.openingCode));
  const [sources, setSources] = useState(() => ({
    html: template?.html || STARTER.html,
    css: template?.css || STARTER.css,
    js: template?.js || STARTER.js,
  }));

  // `onChange` change souvent d'identité chez l'appelant ; le garder dans une
  // ref évite de relancer l'effet de remontée à chaque rendu du parent.
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Remonte l'état courant au parent, après le rendu : un rendu par frappe,
  // pas deux. La mise à jour est fonctionnelle : elle garde ce que le parent a
  // ajouté à côté du code (musique, polices…).
  useEffect(() => {
    onChangeRef.current((previous) => ({
      ...(isCodeConfig(previous) ? previous : {}),
      type: CODE_TYPE,
      ...sources,
      opening,
      openingCode,
    }));
  }, [sources, opening, openingCode]);

  function update(value) {
    if (scope === "opening") {
      setOpeningCode((previous) => (previous ? { ...previous, [file]: value } : previous));
    } else {
      setSources((previous) => ({ ...previous, [file]: value }));
    }
  }

  const current = scope === "opening" ? openingCode : sources;
  const hasPreview = fullscreen && Boolean(preview);

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-50 flex gap-4 bg-ink-900 p-3 sm:p-5"
          : "flex min-h-0 flex-1 flex-col"
      }
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
        <div className="flex shrink-0 items-center justify-between gap-2">
          <Choices
            label={c("scope_label")}
            value={scope}
            onChange={setScope}
            options={Object.keys(FILES).map((key) => ({ value: key, label: c(`scope_${key}`) }))}
          />
          <div className="flex shrink-0">
            {hasPreview && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowPreview((shown) => !shown)}
                aria-label={c(showPreview ? "hide_preview" : "show_preview")}
                title={c(showPreview ? "hide_preview" : "show_preview")}
                className="max-lg:hidden"
              >
                {showPreview ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setFullscreen((full) => !full)}
              aria-label={c(fullscreen ? "exit_fullscreen" : "fullscreen")}
              title={c(fullscreen ? "exit_fullscreen_hint" : "fullscreen")}
            >
              {fullscreen ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
            </Button>
          </div>
        </div>

        {scope === "opening" && (
          <div className={openingCode ? "" : "min-h-0 flex-1 overflow-y-auto"}>
            <OpeningSettings
              value={opening}
              onChange={setOpening}
              inCode={Boolean(openingCode)}
              onWriteCode={() => {
                setOpeningCode(openingToCode(opening));
                setFile("html");
              }}
              onUseStandard={async () => setOpeningCode(null)}
            />
          </div>
        )}

        {current && (
          <>
            <CodeFrame
              label={c("files_label")}
              files={FILES[scope]}
              active={file}
              onActiveChange={setFile}
              scope={scope}
              value={current[file] ?? ""}
              onChange={update}
            />
            <TemplateVariables />
          </>
        )}

        {scope === "invitation" && (
          <ConfirmButton
            title={c("reset_title")}
            description={c("reset_desc")}
            confirmLabel={c("reset_btn")}
            destructive
            onConfirm={async () => setSources(STARTER)}
          >
            <Button variant="ghost" size="sm" className="self-start">
              <RotateCcw aria-hidden="true" />
              {c("reset_btn")}
            </Button>
          </ConfirmButton>
        )}
      </div>

      {hasPreview && showPreview && (
        <div className="relative hidden w-[min(42%,35rem)] shrink-0 overflow-hidden rounded-sm shadow-elevation-3 lg:block">
          {preview}
        </div>
      )}
    </div>
  );
}
