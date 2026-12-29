"use client";

import { cn } from "@/lib/utils";

/**
 * Interrupteur : un réglage ouvert ou fermé. Son nom vient d'un `<label>`
 * (par `id`) ou de `aria-labelledby`.
 */
function Switch({ checked, className, ...props }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-slot="switch"
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "border-flame bg-flame" : "border-input bg-ink-950/45",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block size-4 rounded-full transition-[translate,background-color] duration-200",
          checked ? "translate-x-[1.4rem] bg-ink-900" : "translate-x-[0.2rem] bg-ink-300",
        )}
      />
    </button>
  );
}

export { Switch };
