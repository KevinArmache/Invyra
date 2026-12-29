import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** Champ de recherche, avec sa loupe. Mêmes propriétés que `Input`. */
export default function SearchField({ label, className = "", inputClassName = "", ...props }) {
  return (
    <div className={cn("relative w-full min-w-0", className)}>
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400"
        aria-hidden="true"
      />
      <Input
        type="search"
        placeholder={label}
        aria-label={label}
        className={cn("pl-10", inputClassName)}
        {...props}
      />
    </div>
  );
}
