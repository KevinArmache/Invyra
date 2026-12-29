"use client";

import Field from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Un champ des tarifs : un nombre entier, ou un montant avec son signe, placé
 * comme dans la langue. Dessous, ce que donne la saisie ou pourquoi elle est
 * refusée.
 *
 * @param {string} props.name       son nom pour readPrices (« print.price »)
 * @param {string} [props.label]    écrit au-dessus ; sinon passez `aria-label`
 * @param {string} [props.refusal]  code du refus (`errors.<code>`)
 * @param {(value: string) => void} props.onChange
 */
export default function PricingField({
  name,
  label,
  hint,
  refusal,
  isAmount = false,
  onChange,
  className,
  ...props
}) {
  const { t, locale } = useTranslation();
  const id = name.replaceAll(".", "-");
  const signFirst = locale === "en";

  return (
    <Field
      label={label}
      htmlFor={id}
      hint={hint}
      error={refusal && t(`errors.${refusal}`)}
      className={className}
    >
      <div className="relative">
        <Input
          id={id}
          inputMode={isAmount ? "decimal" : "numeric"}
          autoComplete="off"
          maxLength={20}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(refusal) || undefined}
          aria-describedby={refusal || hint ? `${id}-hint` : undefined}
          className={isAmount ? (signFirst ? "pl-8" : "pr-8") : undefined}
          data-numeric
          {...props}
        />
        {isAmount && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 flex items-center text-sm text-ink-400 ${
              signFirst ? "left-3.5" : "right-3.5"
            }`}
          >
            $
          </span>
        )}
      </div>
    </Field>
  );
}
