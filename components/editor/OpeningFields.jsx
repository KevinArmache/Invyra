"use client";

import { ChoiceField, TextField } from "@/components/editor/fields";
import { useTranslation } from "@/lib/i18n/Context";
import { OPENING_FIELDS } from "@/lib/invitation/opening";

/**
 * Réglages de l'écran d'ouverture standard d'un modèle.
 *
 * @param {string[]} [props.only]  champs à afficher (tous par défaut). Une
 *   ouverture écrite en code n'utilise plus que le monogramme.
 */
export default function OpeningFields({ value, onChange, only }) {
  const { t } = useTranslation();
  const fields = OPENING_FIELDS.filter(({ key }) => !only || only.includes(key));

  function set(key, next) {
    onChange({ ...value, [key]: next });
  }

  return (
    <div className="space-y-5">
      {fields.map(({ key, type, options, max }) =>
        type === "select" ? (
          <ChoiceField
            key={key}
            label={t(`portal.editor.fields.${key}`)}
            value={value?.[key] ?? options[0]}
            onChange={(next) => set(key, next)}
            options={options.map((option) => ({
              value: option,
              label: t(`portal.editor.options.${key}.${option}`),
            }))}
          />
        ) : (
          <TextField
            key={key}
            label={t(`portal.editor.fields.${key}`)}
            value={value?.[key] ?? ""}
            max={max}
            onChange={(next) => set(key, next)}
          />
        ),
      )}
      <p className="text-xs leading-relaxed text-ink-400">
        {t("portal.editor.general.opening_hint")}
      </p>
    </div>
  );
}
