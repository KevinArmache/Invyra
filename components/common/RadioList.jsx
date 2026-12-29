"use client";

import { useId } from "react";

/**
 * Un choix entre quelques options qui demandent une explication ou un
 * chiffre : des lignes, chacune avec un vrai bouton radio. Pour des options
 * d'un mot, Choices suffit.
 *
 * @param {string} props.legend  la question
 * @param {Array<{ value: string, label: string, description?: string, aside?: React.ReactNode }>} props.options
 */
export default function RadioList({ legend, options, value, onChange }) {
  const name = useId();

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm leading-tight font-medium text-ink-100">{legend}</legend>
      <div className="divide-y divide-ink-700 rounded-md border border-ink-600">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-start gap-3 px-4 py-3.5 transition-colors first:rounded-t-md last:rounded-b-md hover:bg-ink-800/60 has-checked:bg-flame/10 has-focus-visible:outline-2 has-focus-visible:outline-flame"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-ink-400 transition-colors after:size-2 after:rounded-full peer-checked:border-flame peer-checked:after:bg-flame"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm leading-snug text-ink-50">{option.label}</span>
              {option.description && (
                <span className="mt-1 block text-xs leading-relaxed text-pretty text-ink-400">
                  {option.description}
                </span>
              )}
            </span>
            {option.aside != null && (
              <span data-numeric className="shrink-0 text-sm text-ink-300">
                {option.aside}
              </span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
