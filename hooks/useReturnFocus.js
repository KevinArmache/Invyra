"use client";

import { useRef } from "react";

/**
 * Où rendre le focus quand une fenêtre se ferme. Radix le rend au bouton
 * déclaré comme déclencheur ; une fenêtre pilotée de l'extérieur n'en a pas,
 * et le focus se perdait en haut de page.
 *
 * Ouverte depuis un menu, la fenêtre rend le focus au bouton du menu : la
 * ligne choisie, elle, a disparu.
 *
 * À l'ouverture, une fenêtre qui contient un aperçu (iframe) prend le focus
 * elle-même : dans l'aperçu, le clavier lui échappe et Échap ne la ferme plus.
 *
 * @param {object} [handlers]  gestionnaires propres à l'appelant ; l'un d'eux
 *   garde la main en appelant `preventDefault` à la fermeture
 */
export function useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus } = {}) {
  const origin = useRef(null);

  return {
    onOpenAutoFocus(event) {
      const active = document.activeElement;
      const menu = active?.closest?.('[role="menu"]');
      origin.current = menu
        ? document.getElementById(menu.getAttribute("aria-labelledby"))
        : active;
      onOpenAutoFocus?.(event);
      const content = event.currentTarget;
      if (!event.defaultPrevented && content?.querySelector("iframe")) {
        event.preventDefault();
        content.focus();
      }
    },
    onCloseAutoFocus(event) {
      onCloseAutoFocus?.(event);
      if (event.defaultPrevented) return;
      event.preventDefault();
      origin.current?.focus?.();
    },
  };
}
