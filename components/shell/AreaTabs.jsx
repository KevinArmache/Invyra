"use client";

import { usePathname } from "next/navigation";

import LinkTabs from "@/components/common/LinkTabs";
import { NAVIGATION, isPageActive } from "@/components/shell/navigation";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Onglets entre les pages d'une même entrée du menu (Équipe, Contacts). Chaque
 * onglet est une vraie page, avec son adresse et son droit ; une personne qui
 * n'en a qu'une n'en voit aucun.
 *
 * @param {string} props.area  clé de l'entrée dans navigation.js
 * @param {Record<string, boolean>} props.permissions
 */
export default function AreaTabs({ area, permissions }) {
  const pathname = usePathname();
  const { t } = useTranslation();

  const item = NAVIGATION.flatMap((group) => group.items).find(({ key }) => key === area);
  const pages = (item?.pages ?? []).filter(
    ({ permission }) => !permission || permissions[permission],
  );
  if (pages.length < 2) return null;

  return (
    <LinkTabs
      label={t(area)}
      className="mb-8"
      items={pages.map((page) => ({
        href: page.href,
        label: t(page.label),
        active: isPageActive(pathname, page),
      }))}
    />
  );
}
