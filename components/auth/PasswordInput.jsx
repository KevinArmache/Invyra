"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { Input } from "@/components/ui/input";
import { useTranslation } from "@/lib/i18n/Context";
import { cn } from "@/lib/utils";

/** Champ de mot de passe, que l'on peut relire. Mêmes propriétés que `Input`. */
export default function PasswordInput({ className, ...props }) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className={cn("pr-12", className)} />
      <button
        type="button"
        onClick={() => setShown(!shown)}
        aria-pressed={shown}
        aria-label={t("common.show_password")}
        title={t(shown ? "common.hide_password" : "common.show_password")}
        className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-r-md text-ink-400 transition-colors hover:text-ink-50"
      >
        <Icon className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
