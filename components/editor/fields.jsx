"use client";

import { useId, useState } from "react";

import Choices from "@/components/common/Choices";
import Field from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { safeUrl } from "@/lib/invitation/html";

/**
 * Champs des éditeurs d'invitation. Images et musique : voir MediaFields.
 */

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/**
 * Une valeur que l'on tape avant qu'elle soit valable : le brouillon reste
 * local, et suit la valeur quand elle change ailleurs.
 */
export function useDraft(value) {
  const [draft, setDraft] = useState(value);
  const [previous, setPrevious] = useState(value);
  if (value !== previous) {
    setPrevious(value);
    setDraft(value);
  }
  return [draft, setDraft];
}

/** Couleur : une couleur incomplète ne part pas dans l'aperçu. */
export function ColorField({ label, value, onChange }) {
  const id = useId();
  const [draft, setDraft] = useDraft(value);

  return (
    <Field label={label} htmlFor={id}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
          className="h-10 w-11 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-1"
        />
        <Input
          id={id}
          value={draft}
          onChange={(event) => {
            const next = event.target.value.trim();
            setDraft(next);
            if (HEX_COLOR.test(next)) onChange(next.toLowerCase());
          }}
          className="font-mono uppercase md:text-xs"
          maxLength={7}
        />
      </div>
    </Field>
  );
}

/** Choix parmi quelques options. */
export function ChoiceField({ label, value, onChange, options }) {
  return (
    <Field label={label}>
      <Choices label={label} value={value} onChange={onChange} options={options} />
    </Field>
  );
}

export function TextField({ label, value, onChange, max, placeholder, hint }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <Input
        id={id}
        value={value}
        maxLength={max}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

export function TextareaField({ label, value, onChange, max, hint }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <Textarea
        id={id}
        value={value}
        maxLength={max}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

/** Lien (https) : local tant que l'adresse n'est pas valide. */
export function LinkField({ label, value, onChange }) {
  const id = useId();
  const [draft, setDraft] = useDraft(value);

  return (
    <Field label={label} htmlFor={id}>
      <Input
        id={id}
        value={draft}
        maxLength={500}
        aria-invalid={(draft && !safeUrl(draft)) || undefined}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          if (!next || safeUrl(next)) onChange(next.trim());
        }}
      />
    </Field>
  );
}
