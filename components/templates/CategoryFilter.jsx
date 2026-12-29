"use client";

import Choices from "@/components/common/Choices";
import { TEMPLATE_CATEGORIES } from "@/lib/templates/categories";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Filtre des modèles par occasion : « Tous », puis chaque catégorie qui a au
 * moins un modèle, dans l'ordre de TEMPLATE_CATEGORIES. La clé vide signifie
 * « Tous ».
 *
 * @param {string[]} props.available  catégories présentes
 * @param {string}   props.value      catégorie retenue ("" = toutes)
 */
export default function CategoryFilter({ available, value, onChange, className }) {
  const { t } = useTranslation();
  const keys = TEMPLATE_CATEGORIES.filter((key) => available.includes(key));
  if (keys.length === 0) return null;

  return (
    <Choices
      label={t("common.categories.label")}
      value={value ?? ""}
      onChange={onChange}
      scroll
      className={className}
      options={["", ...keys].map((key) => ({
        value: key,
        label: t(`common.categories.${key || "all"}`),
      }))}
    />
  );
}
