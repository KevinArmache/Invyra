import { clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Nos tailles de titre (app/globals.css) se remplacent entre elles.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { title: [{ display: ["1", "2", "3", "4", "hero", "scene"] }] } },
});

/** Fusionne des classes Tailwind (conditions via clsx, conflits via tailwind-merge). */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
