"use client";

import { useState } from "react";

import Choices from "@/components/common/Choices";
import CodeTemplateEditor from "@/components/editor/CodeTemplateEditor";
import VisualCodeEditor from "@/components/editor/VisualCodeEditor";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Édition d'une invitation complète, de l'écran d'ouverture au pied de page :
 * sans code (textes, images, liens, couleurs) ou dans le code. On passe
 * librement de l'un à l'autre : chacun repart de la version courante.
 *
 * Le mode code n'est proposé qu'avec `allowCode` (droit « template.manage ») :
 * c'est du HTML/JS arbitraire servi aux invités.
 *
 * @param {object}   props.value     config normalisée
 * @param {function} props.onChange  accepte une config ou une mise à jour fonctionnelle
 * @param {React.ReactNode} [props.preview]  aperçu, repris par l'éditeur de
 *   code en plein écran
 */
export default function InvitationEditor({ value, onChange, allowCode = false, preview }) {
  const { t } = useTranslation();
  // Une page vierge n'a rien à éditer sans code : on ouvre directement le code.
  const [mode, setMode] = useState(() => (value?.html ? "visual" : "code"));
  const activeMode = allowCode ? mode : "visual";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {allowCode && (
        <Choices
          label={t("portal.editor.mode.label")}
          options={["visual", "code"].map((key) => ({
            value: key,
            label: t(`portal.editor.mode.${key}`),
          }))}
          value={activeMode}
          onChange={setMode}
          className="shrink-0"
        />
      )}
      {activeMode === "code" ? (
        <CodeTemplateEditor template={value} onChange={onChange} preview={preview} />
      ) : (
        <VisualCodeEditor template={value} onChange={onChange} />
      )}
    </div>
  );
}
