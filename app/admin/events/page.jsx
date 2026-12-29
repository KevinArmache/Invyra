import { redirect } from "next/navigation";

import { eventsHref } from "@/lib/events/summary";

/** Une seule liste d'événements pour toute l'équipe : l'ancienne adresse y mène. */
export default function AdminEventsPage() {
  redirect(eventsHref({ view: "table" }));
}
