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
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-300 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
        checked ? "border-gold/60 bg-gold/80" : "border-border bg-ink-800",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-block h-4.5 w-4.5 rounded-full shadow-sm transition-transform duration-300",
          checked ? "translate-x-[1.375rem] bg-ink-900" : "translate-x-0.5 bg-ink-300",
        )}
      />
    </button>
  );
}

export { Switch };
