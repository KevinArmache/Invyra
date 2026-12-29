"use client";

import { StatusBadge } from "@/components/shell/primitives";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/lib/i18n/Context";
import { TEMPLATE_CATEGORIES } from "@/lib/templates/categories";
import { TEMPLATE_STATUSES } from "@/lib/templates/gallery";

/** Valeur du menu pour « sans catégorie » : un Select n'accepte pas "". */
const NO_CATEGORY = "none";

/**
 * Libellé et contrôle d'un réglage, dans la barre d'un éditeur. Sur tablette,
 * les réglages se partagent la largeur, bouton compris.
 */
export function Setting({ label, htmlFor, className = "lg:w-44", children }) {
  return (
    <div className={`flex flex-col gap-2 sm:max-lg:min-w-32 sm:max-lg:flex-1 ${className}`}>
      <Label htmlFor={htmlFor} className="text-[0.8125rem]">
        {label}
      </Label>
      {children}
    </div>
  );
}

/**
 * Ce qui se règle sur tout modèle de la galerie : son nom, l'occasion à
 * laquelle il convient, et son avancement.
 *
 * @param {{ name: string, category: string|null, status: string }} props.value
 * @param {(value: object) => void} props.onChange
 */
export default function TemplateSettings({ value, onChange }) {
  const { t } = useTranslation();
  const statusBadge = (key) => (
    <StatusBadge status={key} label={t(`portal.templates.list.status_${key}_badge`)} />
  );

  return (
    <>
      <Setting label={t("portal.templates.editor.name_label")} htmlFor="template-name">
        <Input
          id="template-name"
          value={value.name}
          maxLength={200}
          onChange={(event) => onChange({ ...value, name: event.target.value })}
        />
      </Setting>

      <Setting label={t("common.categories.label")} htmlFor="template-category">
        <Select
          value={value.category ?? NO_CATEGORY}
          onValueChange={(category) =>
            onChange({ ...value, category: category === NO_CATEGORY ? null : category })
          }
        >
          <SelectTrigger id="template-category" className="w-full">
            {/* Écrit ici aussi : le menu ne connaît ses options qu'une fois
                dans le navigateur. */}
            <SelectValue>
              {t(`common.categories.${value.category ?? NO_CATEGORY}`)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_CATEGORY}>{t("common.categories.none")}</SelectItem>
            {TEMPLATE_CATEGORIES.map((key) => (
              <SelectItem key={key} value={key}>
                {t(`common.categories.${key}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Setting>

      <Setting label={t("portal.templates.editor.status_label")} htmlFor="template-status">
        <Select value={value.status} onValueChange={(status) => onChange({ ...value, status })}>
          <SelectTrigger id="template-status" className="w-full">
            <SelectValue>{statusBadge(value.status)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {TEMPLATE_STATUSES.map((key) => (
              <SelectItem key={key} value={key}>
                {statusBadge(key)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Setting>
    </>
  );
}
