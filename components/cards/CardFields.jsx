"use client";

import { Undo2 } from "lucide-react";

import ImagePicker from "@/components/cards/ImagePicker";
import Field from "@/components/common/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CARD_FIELDS } from "@/lib/cards/fields";
import { SAMPLE_CARD } from "@/lib/cards/sample";
import { useTranslation } from "@/lib/i18n/Context";

/** Champs qui prennent toute la largeur. */
const WIDE = new Set(["name", "tagline", "email", "email2", "address"]);

/**
 * Les informations du client, puis son logo et sa photo si le modèle en porte.
 *
 * @param {{ logo: boolean, photo: boolean }} props.slots  images du modèle
 * @param {boolean} props.touched  quelque chose a été saisi
 */
export default function CardFields({
  card,
  onCard,
  slots,
  logo,
  onLogo,
  photo,
  onPhoto,
  touched,
  onReset,
}) {
  const { t } = useTranslation();
  const c = (key) => t(`business_cards.${key}`);

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{c("details_label")}</legend>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="text-sm text-ink-300">{c("details_hint")}</p>
        {touched && (
          <Button type="button" variant="ghost" size="sm" onClick={onReset} className="-mr-3">
            <Undo2 aria-hidden="true" />
            {c("reset")}
          </Button>
        )}
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        {CARD_FIELDS.map(({ key, type = "text", autoComplete = "off", max }) => (
          <Field
            key={key}
            label={c(`fields.${key}.label`)}
            htmlFor={`card-${key}`}
            className={WIDE.has(key) ? "sm:col-span-2" : ""}
          >
            <Input
              id={`card-${key}`}
              name={key}
              type={type}
              autoComplete={autoComplete}
              maxLength={max}
              value={card[key]}
              placeholder={SAMPLE_CARD[key]}
              onChange={(event) => onCard({ ...card, [key]: event.target.value })}
            />
          </Field>
        ))}
      </div>
      {(slots.logo || slots.photo) && (
        <>
          <div className="mt-7 grid gap-6 sm:grid-cols-2">
            {slots.photo && <ImagePicker kind="photo" value={photo} onChange={onPhoto} />}
            {slots.logo && <ImagePicker kind="logo" value={logo} onChange={onLogo} />}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-pretty text-ink-400">{c("image.hint")}</p>
        </>
      )}
    </fieldset>
  );
}
