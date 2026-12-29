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
  const { t } = await getTranslations();
  const template = await getUserTemplateById(id).catch(() => null);
  return { title: template?.name ?? t("portal.templates.list.title") };
}

export default async function EditTemplatePage({ params }) {
  const { id } = await params;
  await requireAuth();

  const template = await getUserTemplateById(id);
  if (!template) notFound();

  const { name, category } = template;
  const status = template.status ?? "draft";

  // Invitation papier ou carte de visite : leur propre éditeur (voir
  // updatePrintTemplate).
  if (template.medium === "print" || template.medium === "card") {
    const config = normalizePrintConfig(template.config);
    if (!config) notFound();
    return (
      <PrintTemplateEditor
        template={{ name, status, category, config }}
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
      template={{ name, status, category, config: toEditableConfig(template.config) }}
      onSave={saveTemplate}
    />
  );
}
