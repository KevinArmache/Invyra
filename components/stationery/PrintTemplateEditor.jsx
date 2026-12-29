"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useCardQr } from "@/components/cards/useCardQr";
import CodeFrame from "@/components/editor/CodeFrame";
import EditorShell from "@/components/editor/EditorShell";
import PaperFace from "@/components/stationery/PaperFace";
import TemplateSettings, { Setting } from "@/components/templates/TemplateSettings";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAction } from "@/hooks/useAction";
import { SAMPLE_CARD, SAMPLE_CARD_EVENT } from "@/lib/cards/sample";
import { useTranslation } from "@/lib/i18n/Context";
import { mainPiece } from "@/lib/print/config";
import { formatDimensions } from "@/lib/print/formats";
import { availablePapers } from "@/lib/print/options";
import { SAMPLE_GUEST, samplePrintEvent } from "@/lib/print/sample";
import { templatesHref } from "@/lib/templates/gallery";

/**
 * Édition d'un modèle papier de la galerie, réservée à qui gère les modèles :
 * un fichier par face, plus le CSS commun, et l'aperçu de la face en cours à
 * taille réduite (lib/print/document.js). Le format est celui du modèle : pour
 * en changer, partez d'un autre modèle ou du script d'insertion.
 *
 * Une carte de visite (`medium="card"`) s'édite de la même façon, avec le
 * titulaire d'exemple (lib/cards/sample.js) et son QR code de contact.
 *
 * @param {{ name, status, category, config }} props.template
 * @param {"print"|"card"} [props.medium]
 * @param {(name, config, status, category) => Promise} props.onSave
 */
export default function PrintTemplateEditor({ template, medium = "print", onSave }) {
  const isCard = medium === "card";
  const { t } = useTranslation();
  const s = (key) => t(`stationery.${key}`);
  const router = useRouter();
  const act = useAction();
  const [settings, setSettings] = useState({
    name: template.name,
    status: template.status,
    category: template.category,
  });
  const [config, setConfig] = useState(template.config);
  const { format } = mainPiece(config);
  const [file, setFile] = useState(format?.faces[0] ?? "css");
  const [isSaving, setIsSaving] = useState(false);
  const event = useMemo(
    () => (isCard ? SAMPLE_CARD_EVENT : samplePrintEvent(settings.category)),
    [isCard, settings.category],
  );
  const qr = useCardQr(isCard ? SAMPLE_CARD : null);

  if (!format) return null;

  function update(value) {
    setConfig((current) => {
      if (file === "css") return { ...current, css: value };
      const [first, ...others] = current.pieces;
      return {
        ...current,
        pieces: [{ ...first, faces: { ...first.faces, [file]: value } }, ...others],
      };
    });
  }

  async function handleSave() {
    setIsSaving(true);
    const { name, status, category } = settings;
    if (await act(() => onSave(name.trim(), config, status, category))) {
      toast.success(t("portal.templates.editor.success"));
      router.refresh();
    }
    setIsSaving(false);
  }

  const files = [
    ...format.faces.map((face) => ({ key: face, label: s(`faces.${face}`), language: "html" })),
    { key: "css", label: s("editor.css_tab"), language: "css" },
  ];
  const face = file === "css" ? format.faces[0] : file;

  return (
    <EditorShell
      back={{
        href: templatesHref({ medium }),
        label: t(`portal.templates.list.medium_${medium}`),
      }}
      title={t("portal.templates.editor.title_edit")}
      fields={
        <>
          <TemplateSettings value={settings} onChange={setSettings} />
          <Setting label={s("paper_label")} htmlFor="template-paper" className="lg:w-36">
            <Select
              value={config.paper}
              onValueChange={(paper) => setConfig((current) => ({ ...current, paper }))}
            >
              <SelectTrigger id="template-paper" className="w-full">
                <SelectValue>{s(`papers.${config.paper}.name`)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {availablePapers().map((paper) => (
                  <SelectItem key={paper.id} value={paper.id}>
                    {s(`papers.${paper.id}.name`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Setting>
        </>
      }
      panes={[{ key: "edit", label: t("portal.editor.general.mode_edit") }]}
      pane="edit"
      preview={
        <figure className="w-full max-w-md">
          <div className="overflow-hidden rounded-[2px] shadow-elevation-3">
            <PaperFace
              config={config}
              face={face}
              event={event}
              guestName={SAMPLE_GUEST}
              qr={qr}
              lazy={false}
            />
          </div>
          <figcaption className="mt-4 text-center text-sm text-ink-300">
            {s(`faces.${face}`)}
            <span className="mt-0.5 block text-xs text-ink-400">
              {s(`formats.${format.id}`)},{" "}
              <span data-numeric>{formatDimensions(format.trim)}</span>
            </span>
          </figcaption>
        </figure>
      }
      saveLabel={t("portal.templates.editor.save_btn")}
      saving={isSaving}
      canSave={Boolean(settings.name.trim())}
      onSave={handleSave}
    >
      <CodeFrame
        label={s("faces_label")}
        files={files}
        active={file}
        onActiveChange={setFile}
        value={(file === "css" ? config.css : config.pieces[0].faces[file]) ?? ""}
        onChange={update}
      />
      <p className="mt-3 shrink-0 text-xs leading-relaxed text-ink-400">
        {s("editor.format_hint")}
      </p>
    </EditorShell>
  );
}
