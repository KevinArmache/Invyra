"use client";

import { Check, Languages } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/lib/i18n/Context";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n/config";

export function LanguageSwitcher({ className = "" }) {
  const { locale, changeLocale, t } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={`px-2.5 ${className}`}
          // Le texte visible fait partie du nom, pour la commande vocale.
          aria-label={`${locale.toUpperCase()}, ${t("common.language")}`}
        >
          <Languages strokeWidth={1.5} aria-hidden="true" />
          {locale.toUpperCase()}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-36">
        {LOCALES.map((code) => (
          <DropdownMenuItem
            key={code}
            lang={code}
            onClick={() => changeLocale(code)}
            className="justify-between"
          >
            {LOCALE_LABELS[code]}
            {locale === code && <Check className="text-flame" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
