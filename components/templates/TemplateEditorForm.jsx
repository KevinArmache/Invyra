"use client";

import { useState } from "react";
import { toast } from "sonner";

import EditorShell, { PreviewSheet } from "@/components/editor/EditorShell";
import InvitationEditor from "@/components/editor/InvitationEditor";
import LivePreview from "@/components/editor/LivePreview";
import TemplateSettings from "@/components/templates/TemplateSettings";
import { useAction } from "@/hooks/useAction";
import { useLeaveAfterAction } from "@/hooks/useLeaveAfterAction";
import { useTranslation } from "@/lib/i18n/Context";
import { emptyCodeConfig } from "@/lib/templates/config";
import { SAMPLE_EVENT } from "@/lib/templates/sample-event";

/**
 * Édition d'un modèle en ligne de la galerie, réservée à qui gère les modèles.
 *
 * @param {object} [props.template]  modèle à modifier, `{ name, status,
 *   category, config }` ; absent pour en créer un
 * @param {(name, config, status, category) => Promise} props.onSave
 */
export default function TemplateEditorForm({ template, onSave }) {
  const { t } = useTranslation();
  const act = useAction();
  const leaveTo = useLeaveAfterAction();
  const [settings, setSettings] = useState({
    name: template?.name ?? "",
    status: template?.status ?? "draft",
    category: template?.category ?? null,
  });
  // Un nouveau modèle part du code de départ (voir CodeTemplateEditor).
  const [config, setConfig] = useState(template?.config ?? emptyCodeConfig());
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    setIsSaving(true);
    const { name, status, category } = settings;
    if (!(await act(() => onSave(name.trim(), config, status, category)))) {
      setIsSaving(false);
      return;
    }
    toast.success(t("portal.templates.editor.success"));
    leaveTo("/dashboard/templates");
  }

  const preview = <LivePreview template={config} event={SAMPLE_EVENT} />;

  return (
    <EditorShell
      back={{ href: "/dashboard/templates", label: t("portal.templates.list.title") }}
      title={t(template ? "portal.templates.editor.title_edit" : "portal.templates.editor.title_new")}
      fields={<TemplateSettings value={settings} onChange={setSettings} />}
      panes={[{ key: "edit", label: t("portal.editor.general.mode_edit") }]}
      pane="edit"
      preview={<PreviewSheet>{preview}</PreviewSheet>}
      saveLabel={t("portal.templates.editor.save_btn")}
      saving={isSaving}
      canSave={Boolean(settings.name.trim())}
      onSave={handleSave}
    >
      <InvitationEditor value={config} onChange={setConfig} allowCode preview={preview} />
    </EditorShell>
  );
}
