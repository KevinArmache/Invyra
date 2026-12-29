import { redirect } from "next/navigation";

/** Les statistiques sont sur l'accueil de l'espace : l'ancienne adresse y mène. */
export default function AnalyticsPage() {
  redirect("/dashboard#figures");
}
