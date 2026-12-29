import { cn } from "@/lib/utils";

/**
 * Le carton de table d'une personne : son initiale, gravée. Décoratif, son nom
 * est toujours écrit à côté.
 */
export default function InitialAvatar({ name, className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "plate flex size-9 shrink-0 items-center justify-center border border-metal/55 bg-ink-850 pt-0.5 font-display text-xl leading-none text-ink-50",
        className,
      )}
    >
      {(name || "?").trim().charAt(0).toUpperCase()}
    </span>
  );
}
