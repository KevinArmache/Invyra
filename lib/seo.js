import { languageTag } from "@/lib/i18n/config";
import { SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * Aperçu d'un lien partagé : une scène de l'accueil et la marque, pour le site
 * (« home ») et pour chaque catalogue (public/share, faites par
 * design/share.mjs).
 */
export function shareImage(page, alt) {
  return { url: `/share/${page}.jpg`, width: 1200, height: 630, alt };
}

/**
 * Métadonnées d'une page publique : titre, description, adresse canonique et
 * aperçu des liens partagés.
 *
 * Sans image à elle, une page montre celle du site.
 *
 * @param {{ t: Function, locale: string }} i18n  retour de getTranslations()
 * @param {object} page
 * @param {string} [page.path]  adresse canonique, sans l'origine
 * @param {boolean} [page.fullTitle]  le titre porte déjà le nom du site
 * @param {{ url: string, alt: string, width?: number, height?: number }} [page.image]
 * @param {boolean} [page.index]  faux : la page ne se référence pas
 */
export function pageMetadata(
  { t, locale },
  { title, fullTitle = false, description, path, image, index = true },
) {
  const images = [image ?? shareImage("home", t("home.meta.og_alt"))];
  return {
    title: fullTitle ? { absolute: title } : title,
    description,
    ...(path && { alternates: { canonical: path } }),
    ...(!index && { robots: { index: false, follow: true } }),
    openGraph: {
      title,
      description,
      ...(path && { url: path }),
      type: "website",
      siteName: SITE_NAME,
      locale: languageTag(locale).replace("-", "_"),
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/**
 * Fil d'Ariane, en données structurées.
 *
 * @param {Array<[string, string]>} trail  nom et chemin de chaque page
 */
export function breadcrumbs(trail) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: `${SITE_URL}${path}`,
    })),
  };
}

/**
 * Prix d'une invitation, en données structurées, ou null s'il est sur devis.
 *
 * @param {{ price: number | null, minimum?: number }} offer  le prix (voir
 *   lib/pricing/prices.js) et la plus petite commande
 */
export function invitationOffer({ price, minimum, ...details }) {
  if (price === null) return null;
  return {
    "@type": "Offer",
    ...details,
    price: String(price),
    priceCurrency: "USD",
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price,
      priceCurrency: "USD",
      unitText: "invitation",
    },
    ...(minimum && {
      eligibleQuantity: { "@type": "QuantitativeValue", minValue: minimum },
    }),
  };
}
