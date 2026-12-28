"use server";

import { redirect } from "next/navigation";

import { setSubscription } from "@/lib/email/subscription";

/**
 * Désabonnement et réabonnement depuis la page /unsubscribe, sans connexion :
 * le jeton signé du lien prouve à quel compte ou à quelle adresse de contact
 * il appartient (voir lib/email/unsubscribe.js). Seule la préférence des e-mails d'annonce
 * change ; les e-mails liés aux événements ne sont pas concernés.
 */
export async function updateSubscription(formData) {
  const token = String(formData.get("token") ?? "");
  const subscribe = formData.get("subscribe") === "1";

  await setSubscription(token, subscribe);

  redirect(`/unsubscribe?token=${encodeURIComponent(token)}&updated=1`);
}
