"use client";

import { useState } from "react";
import { Code2 } from "lucide-react";
import { toast } from "sonner";

import { saveTemplate } from "@/app/actions/template";
import EditorShell, { PreviewSheet } from "@/components/editor/EditorShell";
import InvitationEditor from "@/components/editor/InvitationEditor";
import LivePreview from "@/components/editor/LivePreview";
import { MusicField } from "@/components/editor/MediaFields";
import TemplateGallery from "@/components/templates/TemplateGallery";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useLeaveAfterAction } from "@/hooks/useLeaveAfterAction";
import { useTranslation } from "@/lib/i18n/Context";
import { emptyCodeConfig } from "@/lib/templates/config";
import { toEditableConfig } from "@/lib/templates/validation";

/**
 * Invitation d'un événement : on part d'un modèle de la galerie, puis on le
 * personnalise. Rien n'est écrit en base avant « Enregistrer » : choisir un
 * modèle ne fait que remplacer l'état local.
 *
 * La personnalisation porte sur la copie propre à l'événement, de l'écran
 * d'ouverture au pied de page : sans code pour tous, et dans le code pour qui
 * gère les modèles (voir InvitationEditor), qui peut aussi partir d'une page
 * vierge.
 *
 * @param {boolean} [props.canCode]  droit « template.manage »
 */
export default function EventTemplateEditor({ event, templates, canCode = false }) {
  const { t } = useTranslation();
  const e = (key) => t(`portal.events.edit.${key}`);
  const act = useAction();
  const leaveTo = useLeaveAfterAction();
  const [template, setTemplate] = useState(() => toEditableConfig(event.invitationTemplate));
  // Modèle de la galerie choisi depuis l'ouverture, pas encore enregistré.
  const [sourceId, setSourceId] = useState(null);
  const [pane, setPane] = useState(template ? "customize" : "gallery");
  const [isSaving, setIsSaving] = useState(false);

  const selectedId = sourceId ?? event.templateSourceId ?? null;
  const sourceName = templates?.find((item) => item.id === selectedId)?.name;

  async function handleSave() {
    setIsSaving(true);
    if (!(await act(() => saveTemplate(event.id, template, sourceId ?? undefined)))) {
      setIsSaving(false);
      return;
    }
    toast.success(e("template_saved"));
    leaveTo(`/dashboard/events/${event.id}`);
  }

  function handlePick(templateId, config) {
    setTemplate(toEditableConfig(config));
    setSourceId(templateId);
    setPane("customize");
    toast.info(e("template_applied_pending"));
  }

  const preview = template && <LivePreview template={template} event={event} />;

  return (
    <EditorShell
      back={{ href: `/dashboard/events/${event.id}`, label: event.title }}
      title={e(template ? "configure_invitation" : "select_template")}
      description={
        template ? (
          <>
            {e("copy_notice")}
            {sourceName && ` ${e("copy_source")} ${sourceName}.`}
          </>
        ) : (
          e("empty_desc")
        )
      }
      panes={[
        { key: "gallery", label: e("tab_gallery"), wide: true },
        ...(template
          ? [
              { key: "customize", label: e("tab_customize") },
              { key: "music", label: e("tab_music") },
            ]
          : []),
      ]}
      pane={pane}
      onPaneChange={setPane}
      preview={preview && <PreviewSheet>{preview}</PreviewSheet>}
      saveLabel={e("save_and_exit")}
      saving={isSaving}
      canSave={Boolean(template)}
      onSave={handleSave}
    >
      {pane === "gallery" ? (
        <div className="min-h-0 flex-1 overflow-y-auto lg:pr-2">
          <TemplateGallery templates={templates} selectedId={selectedId} onSelect={handlePick} />
          {canCode && (
            <Button
              variant="ghost"
              className="mt-6"
              onClick={() => {
                setTemplate(emptyCodeConfig());
                setPane("customize");
              }}
            >
              <Code2 aria-hidden="true" />
              {e("blank_code")}
            </Button>
          )}
        </div>
      ) : pane === "music" ? (
        <MusicField
          value={template.music?.url ?? ""}
          onChange={(url) =>
            setTemplate((previous) => ({ ...previous, music: url ? { url } : null }))
          }
        />
      ) : (
        <InvitationEditor
          // Repart des emplacements du modèle qu'on vient de choisir.
          key={sourceId ?? "current"}
          value={template}
          onChange={setTemplate}
          allowCode={canCode}
          preview={preview}
        />
      )}
    </EditorShell>
  );
}
