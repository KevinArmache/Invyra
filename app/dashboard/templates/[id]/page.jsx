import { notFound } from "next/navigation";

import { requireAuth } from "@/app/actions/auth";
import {
  getUserTemplateById,
  updatePrintTemplate,
  updateUserTemplate,
} from "@/app/actions/template";
import TemplateEditorForm from "@/components/templates/TemplateEditorForm";
import PrintTemplateEditor from "@/components/stationery/PrintTemplateEditor";
import { toEditableConfig } from "@/lib/templates/validation";
import { normalizePrintConfig } from "@/lib/print/config";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const template = await getUserTemplateById(id);
    return { title: template.name };
  } catch {
    const { t } = await getTranslations();
    return { title: t("portal.templates.list.title") };
  }
}

export default async function EditTemplatePage({ params }) {
  const { id } = await params;
  await requireAuth();

  let template;
  try {
    template = await getUserTemplateById(id);
  } catch {
    // Modèle inexistant, ou droit « template.manage » absent.
    notFound();
  }

  // Invitation papier ou carte de visite : leur propre éditeur (voir
  // updatePrintTemplate).
  if (template.medium === "print" || template.medium === "card") {
    const config = normalizePrintConfig(template.config);
    if (!config) notFound();
    return (
      <PrintTemplateEditor
        initialName={template.name}
        initialStatus={template.status ?? "draft"}
        initialCategory={template.category}
        initialConfig={config}
        medium={template.medium}
        onSave={updatePrintTemplate.bind(null, id)}
      />
    );
  }

  // `bind` fige l'identifiant côté serveur : le client ne peut pas le
  // remplacer pour écrire dans le modèle d'un autre utilisateur.
  const saveTemplate = updateUserTemplate.bind(null, id);

  return (
    <TemplateEditorForm
      isEditing
      initialName={template.name}
      initialStatus={template.status ?? "draft"}
      initialCategory={template.category}
      initialConfig={toEditableConfig(template.config)}
      allowCode
      onSave={saveTemplate}
    />
  );
}
