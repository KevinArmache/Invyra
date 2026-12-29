"use client";

import { useSyncExternalStore } from "react";

import { LEVEL_KEY, TALL_ENOUGH } from "@/lib/home/level";

const CHANGED = "invyra:scene";

function subscribe(onChange) {
  const tall = window.matchMedia(TALL_ENOUGH);
  window.addEventListener(CHANGED, onChange);
  tall.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    tall.removeEventListener("change", onChange);
  };
}

const chosen = () => document.documentElement.dataset.scene ?? "light";

/** Niveau choisi : "full", "light" ou "calm" ; `null` avant l'hydratation. */
export function useSceneLevel() {
  return useSyncExternalStore(subscribe, chosen, () => null);
}

/** Vrai quand le récit suit vraiment le défilement, sur cet écran. */
export function useStoryRuns() {
  return useSyncExternalStore(
    subscribe,
    () => chosen() === "full" && window.matchMedia(TALL_ENOUGH).matches,
    () => false,
  );
}

/** Change de niveau et retient ce choix. */
export function chooseSceneLevel(level) {
  document.documentElement.dataset.scene = level;
  try {
    window.localStorage.setItem(LEVEL_KEY, level);
  } catch {
    // Stockage refusé : le choix vaut pour cette visite.
  }
  window.dispatchEvent(new Event(CHANGED));
}
