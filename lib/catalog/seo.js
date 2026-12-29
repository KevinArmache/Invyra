import { CATALOGS, catalogHref, publicTemplatePath } from "@/lib/catalog/mediums";
import { languageTag } from "@/lib/i18n/config";
import { breadcrumbs, pageMetadata, shareImage } from "@/lib/seo";
import { PRINT_MIN_QUANTITY, PRINT_PRICE_USD, SITE_URL, formatUsd } from "@/lib/site";

/**
 * Textes d'un catalogue, sous `catalog.<medium>`. Le prix et la commande
 * minimum viennent de lib/site.js : un texte ne les écrit jamais en clair.
 */
export function catalogText(medium, { t, locale }) {
  return (key) =>
    t(`catalog.${medium}.${key}`)
      .replace("{price}", formatUsd(PRINT_PRICE_USD, locale))
      .replace("{min}", String(PRINT_MIN_QUANTITY));
}

const catalogImage = (medium, c) => shareImage(CATALOGS[medium].page, c("og_alt"));

/** Titre de la vue, précédé de l'occasion choisie. */
function viewTitle(medium, category, i18n) {
  const title = catalogText(medium, i18n)("meta_title");
  return category ? `${i18n.t(`common.categories.${category}`)} · ${title}` : title;
}

export function catalogMetadata(medium, { category, total, failed }, i18n) {
  const c = catalogText(medium, i18n);
  return pageMetadata(i18n, {
    title: viewTitle(medium, category, i18n),
    description: c("meta_description"),
    path: catalogHref(medium, category),
    image: catalogImage(medium, c),
    // Un catalogue vide n'a rien à proposer aux moteurs de recherche. Une base
    // muette ne dit rien du catalogue : la page garde sa place chez eux.
    index: failed || total > 0,
  });
}

/** La collection et ses modèles, puis le fil d'Ariane, en données structurées. */
export function catalogGraph(medium, { category, templates }, i18n) {
  const c = catalogText(medium, i18n);
  const url = `${SITE_URL}${catalogHref(medium, category)}`;
  return [
    {
      "@type": "CollectionPage",
      "@id": `${url}#collection`,
      url,
      name: viewTitle(medium, category, i18n),
      description: c("meta_description"),
      inLanguage: languageTag(i18n.locale),
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: templates.length,
        itemListElement: templates.map((template, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: `${SITE_URL}${publicTemplatePath(medium, template.id)}`,
          name: template.name,
        })),
      },
    },
    trail(medium, i18n),
  ];
}

/**
 * Métadonnées de la page d'un modèle, ou d'une page introuvable s'il n'existe
 * pas (ou plus).
 *
 * @param {{ id: string, name: string } | null} template
 * @param {string | null} [photo]  photo du modèle, image du lien partagé
 */
export function templateMetadata(medium, template, i18n, photo) {
  const { t } = i18n;
  if (!template) return { title: t("notfound.meta_title"), robots: { index: false } };
  const c = catalogText(medium, i18n);
  return pageMetadata(i18n, {
    title: c("template_title").replace("{name}", template.name),
    description: c("template_description").replace("{name}", template.name),
    path: publicTemplatePath(medium, template.id),
    image: photo ? { url: photo, alt: template.name } : catalogImage(medium, c),
  });
}

/**
 * Un modèle en données structurées, puis son fil d'Ariane.
 *
 * @param {object} [details]  ce qui lui est propre : type, image, offres
 */
export function templateGraph(medium, template, i18n, details) {
  const c = catalogText(medium, i18n);
  const url = `${SITE_URL}${publicTemplatePath(medium, template.id)}`;
  return [
    {
      "@type": "CreativeWork",
      "@id": `${url}#template`,
      url,
      name: template.name,
      description: c("template_description").replace("{name}", template.name),
      inLanguage: languageTag(i18n.locale),
      isPartOf: { "@id": `${SITE_URL}/#website` },
      ...details,
    },
    trail(medium, i18n, template),
  ];
}

/** Fil d'Ariane d'un catalogue, ou de l'un de ses modèles. */
function trail(medium, i18n, template) {
  return breadcrumbs(
    [
      [i18n.t("catalog.home"), "/"],
      [catalogText(medium, i18n)("title"), CATALOGS[medium].path],
      template && [template.name, publicTemplatePath(medium, template.id)],
    ].filter(Boolean),
  );
}
