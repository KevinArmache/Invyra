"use client";

import { ChevronDown } from "lucide-react";

import { useTranslation } from "@/lib/i18n/Context";

/** Jetons remplacés au rendu (voir tokenValues, lib/invitation/document.js). */
const VARIABLES = [
  "EVENT_TITLE",
  "GUEST_NAME",
  "EVENT_DATE",
  "TIME",
  "EVENT_LOCATION",
  "DRESS_CODE",
  "EVENT_DESCRIPTION",
  "CUSTOM_MESSAGE",
  "CONTACT_PHONE",
  "COUNTDOWN_DATE",
  "MONOGRAM",
  "GUEST_QR",
];

/** Aide-mémoire de l'éditeur de code : ce qu'écrit chaque jeton. */
export default function TemplateVariables() {
  const { t } = useTranslation();
  const v = (key) => t(`portal.editor.code.variables.${key}`);

  return (
    <details className="surface group shrink-0 text-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-ink-300 transition-colors hover:text-ink-50">
        {v("title")}
        <ChevronDown
          className="size-4 text-ink-400 transition-transform duration-200 group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="max-h-56 overflow-y-auto border-t border-ink-700 px-4 py-3">
        <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[auto_1fr]">
          {VARIABLES.map((name) => (
            <div key={name} className="contents">
              <dt className="font-mono text-xs leading-5 text-flame select-all">{`{{${name}}}`}</dt>
              <dd className="text-xs leading-5 text-ink-300 max-sm:mb-1">{v(name)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs leading-relaxed text-ink-400">{v("note")}</p>
      </div>
    </details>
  );
}
