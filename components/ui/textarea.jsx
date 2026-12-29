"use client";

import { fieldClasses } from "@/components/ui/input";
import { useEarlyTyping } from "@/hooks/useEarlyTyping";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }) {
  const field = useEarlyTyping(props);
  return (
    <textarea
      ref={field}
      data-slot="textarea"
      className={cn(fieldClasses, "field-sizing-content min-h-20 py-2.5 leading-relaxed", className)}
      {...props}
    />
  );
}

export { Textarea };
