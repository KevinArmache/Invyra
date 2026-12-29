import { CATALOGS } from "@/lib/catalog/mediums";

/**
 * Pages publiques, dans l'ordre du menu et du pied de page. Un catalogue sans
 * modèle n'y figure pas.
 *
 * @param {{ digital: boolean, print: boolean, card: boolean }} catalogs
 */
export function siteLinks(catalogs, t) {
  return [
    ...Object.entries(CATALOGS)
      .filter(([medium]) => catalogs[medium])
      .map(([medium, { path, page }]) => ({ id: page, href: path, label: t(`site.${medium}`) })),
    { id: "request", href: "/#request", label: t("site.pricing") },
    { id: "faq", href: "/#faq", label: t("site.faq"), footerOnly: true },
  ];
}
