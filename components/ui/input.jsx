"use client";

import { useEarlyTyping } from "@/hooks/useEarlyTyping";
import { cn } from "@/lib/utils";

/**
 * Un champ se remplit comme un carton : fond creusé, filet net. 16 px au
 * moins sur téléphone, sans quoi iOS agrandit la page à la prise du focus.
 */
export const fieldClasses =
  "w-full min-w-0 rounded-md border border-input bg-ink-950/45 px-3.5 text-base text-ink-50 transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-ink-400 hover:border-ink-400 focus-visible:border-flame focus-visible:ring-3 focus-visible:ring-flame/25 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/25 md:text-sm";

function Input({ className, type, ...props }) {
  const field = useEarlyTyping(props);
  return (
    <input
      ref={field}
      type={type}
      data-slot="input"
      className={cn(
        fieldClasses,
        "h-11 py-1 file:mr-3 file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-ink-50 md:h-10",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
