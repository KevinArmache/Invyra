"use client";

import { useId } from "react";

import { Switch } from "@/components/ui/switch";

/** Un réglage : ce qu'il ouvre, au besoin ce qu'il change, et son interrupteur. */
export default function SwitchRow({ label, description, checked, onToggle, disabled }) {
  const id = useId();

  return (
    <div className="flex items-start justify-between gap-6">
      <div className="min-w-0">
        <p id={id} className="text-[0.9375rem] leading-snug text-ink-50">
          {label}
        </p>
        {description && (
          <p
            id={`${id}-desc`}
            className="mt-1 max-w-xl text-sm leading-relaxed text-pretty text-ink-400"
          >
            {description}
          </p>
        )}
      </div>
      <Switch
        checked={checked}
        onClick={onToggle}
        disabled={disabled}
        aria-labelledby={id}
        aria-describedby={description ? `${id}-desc` : undefined}
      />
    </div>
  );
}
