import { notFound, redirect } from "next/navigation";

import { requireAuth } from "@/app/actions/auth";
import { getEventById } from "@/app/actions/event";
import EditEventForm from "@/components/events/EditEventForm";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.events.edit.title") };
}

export default async function EditEventPage({ params }) {
  const { id } = await params;
  const { permissions } = await requireAuth();
  if (!permissions["event.edit"]) redirect(`/dashboard/events/${id}`);

  let event;
  try {
    event = await getEventById(id);
  } catch {
    notFound();
  }

  return <EditEventForm event={event} />;
}
