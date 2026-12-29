import { notFound, permanentRedirect } from "next/navigation";

import { getSession } from "@/app/actions/auth";
import JsonLd from "@/components/site/JsonLd";
import PublicTemplateView from "@/components/templates/PublicTemplateView";
import { PALETTE } from "@/lib/brand/palette";
import { getPublicTemplate } from "@/lib/catalog/data";
import { publicTemplatePath } from "@/lib/catalog/mediums";
import { templateGraph, templateMetadata } from "@/lib/catalog/seo";
import { getTranslations } from "@/lib/i18n/server";
import { templateLook } from "@/lib/templates/look";
import { sampleEvent } from "@/lib/templates/sample-event";
import { toEditableConfig } from "@/lib/templates/validation";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const [template, i18n] = await Promise.all([getPublicTemplate(id), getTranslations()]);
  // La photo principale du modèle fait l'aperçu du lien partagé ; sans photo,
  // l'image du site prend le relais.
  const digital = template?.medium === "digital" ? template : null;
  const photo = digital && templateLook(toEditableConfig(digital.config)).image;
  return templateMetadata("digital", digital, i18n, photo);
}

/**
 * La page d'une invitation en ligne de la galerie, celle qu'ouvre un lien
 * partagé (voir ShareTemplateButton). Aucun compte n'est demandé. Seuls les
 * modèles publiés ou mis en avant y sont visibles.
 */
export default async function PublicTemplatePage({ params }) {
  const { id } = await params;
  const [template, viewer, i18n] = await Promise.all([
    getPublicTemplate(id),
    getSession(),
    getTranslations(),
  ]);
  if (!template) notFound();
  // Une invitation papier et une carte de visite ont leur propre page.
  if (template.medium !== "digital") {
    permanentRedirect(publicTemplatePath(template.medium, template.id));
  }

  const { t } = i18n;
  const look = templateLook(toEditableConfig(template.config));

  return (
    <>
      <JsonLd graph={templateGraph("digital", template, i18n, look.image && { image: look.image })} />
      <PublicTemplateView
        template={template}
        event={sampleEvent()}
        background={look.background ?? PALETTE.night900}
        categoryLabel={
          template.category ? t(`common.categories.${template.category}`) : null
        }
        canCreate={Boolean(viewer?.permissions["event.create"])}
        t={t}
      />
    </>
  );
}
