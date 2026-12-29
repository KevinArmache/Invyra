"use client";

import { useRouter } from "next/navigation";

/**
 * Quitter un écran une fois sa Server Action terminée : on va sur `href`, et
 * toutes les pages sont relues, pour que le retour en arrière ne montre pas un
 * formulaire rempli des anciennes valeurs.
 *
 * `router.push()` puis `router.refresh()` juste après `await action()` figent
 * la page (vu avec Next 16.1) : l'action occupe encore la file du routeur,
 * `push()` prend sa place, et le `refresh()` accroché derrière elle ne part
 * jamais. Rendre la main une fois laisse Next clore l'action ; la suite passe
 * alors dans l'ordre.
 *
 * @returns {(href: string) => Promise<void>}
 */
export function useLeaveAfterAction() {
  const router = useRouter();

  return async function leaveTo(href) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    router.push(href);
    router.refresh();
  };
}
