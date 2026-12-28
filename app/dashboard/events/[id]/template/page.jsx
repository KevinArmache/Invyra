import { notFound, redirect } from "next/navigation";

import { requireAuth } from "@/app/actions/auth";
import { getEventById } from "@/app/actions/event";
import { getTemplates } from "@/app/actions/template";
import EventTemplateEditor from "@/components/events/detail/EventTemplateEditor";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.events.edit.configure_invitation") };
}

export default async function EventTemplatePage({ params }) {
  const { id } = await params;
  const { permissions } = await requireAuth();
  if (!permissions["event.design"]) redirect(`/dashboard/events/${id}`);

  let event;
  let templates;
  try {
    // La galerie est chargée en même temps que l'événement : elle n'a donc
    // plus à afficher son propre état de chargement à l'ouverture de l'onglet.
    [event, templates] = await Promise.all([getEventById(id), getTemplates()]);
  } catch {
    notFound();
  }

  return (
    <EventTemplateEditor
      event={event}
      templates={templates}
      canCode={permissions["template.manage"]}
    />
  );
}
