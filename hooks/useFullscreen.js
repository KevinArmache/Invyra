"use client";

import { useEffect, useState } from "react";

/**
 * Un panneau qui peut couvrir toute la fenêtre : la page derrière ne défile
 * plus, et Échap en sort. Une touche Échap déjà traitée ailleurs (suggestion
 * de l'éditeur, boîte de dialogue ouverte) est ignorée.
 *
 * @returns {[boolean, React.Dispatch<React.SetStateAction<boolean>>]}
 */
export function useFullscreen() {
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    function handleKey(event) {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector('[role="alertdialog"], [role="dialog"]')
      ) {
        setFullscreen(false);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => {
      root.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [fullscreen]);

  return [fullscreen, setFullscreen];
}
