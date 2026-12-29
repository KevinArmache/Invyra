import { cache } from "react";

import { ALL_CATALOGS } from "@/lib/catalog/mediums";
import { prisma } from "@/lib/prisma";
import { normalizePrintConfig } from "@/lib/print/config";
import { TEMPLATE_CATEGORIES, normalizeCategory } from "@/lib/templates/categories";
import { templateLook } from "@/lib/templates/look";
import { toEditableConfig } from "@/lib/templates/validation";

/**
 * Les modèles que tout le monde peut voir : les trois catalogues (invitations
 * en ligne, invitations papier, cartes de visite), la page de chaque modèle et
 * l'accueil.
 *
 * Volontairement pas des Server Actions : un fichier "use server" exposerait
 * ces fonctions comme points d'entrée appelables par n'importe qui. Ici, elles
 * ne sont importées que par des Server Components et des routes.
 *
 * `medium` : "digital", "print" ou "card".
 */

/**
 * Condition d'un modèle visible publiquement : un modèle de la galerie (pas
 * la copie d'un événement, qui porte les textes d'un client), publié
 * (terminé) ou mis en avant. Les brouillons restent privés.
 */
export const PUBLIC_TEMPLATE_WHERE = {
  eventId: null,
  OR: [{ status: "completed" }, { featured: true }],
};

const CARD = { id: true, name: true, category: true, config: true };
// L'identifiant départage les dates égales : un ordre stable.
const LATEST_FIRST = [{ updatedAt: "desc" }, { id: "asc" }];

/** Un modèle papier prêt à dessiner, ou null si sa configuration est illisible. */
function paperTemplate({ config, ...template }) {
  const normalized = normalizePrintConfig(config);
  return normalized && { ...template, config: normalized };
}

/**
 * Une invitation en ligne, sans son code : il pèse trop pour partir avec la
 * page, et se demande à l'approche (/api/templates/[id]). Sa couleur de fond
 * tient la place.
 */
function onlineTemplate({ config, ...template }) {
  return { ...template, background: templateLook(toEditableConfig(config)).background };
}

/**
 * Un catalogue montre les coups de cœur (étoile d'un administrateur), quel que
 * soit leur statut. Tant qu'aucun modèle n'est étoilé, il montre ceux qui sont
 * terminés, pour ne jamais rester vide.
 */
const catalogWhere = cache(async (medium) => {
  const featured = { medium, eventId: null, featured: true };
  const count = await prisma.template.count({ where: featured });
  return count > 0 ? featured : { medium, eventId: null, status: "completed" };
});

/**
 * Un catalogue public, filtrable par occasion.
 *
 * @returns {Promise<{
 *   templates: Array<{ id: string, name: string, category: string|null,
 *     background?: string|null, config?: object }>,
 *   total: number, category: string|null, categories: string[], failed?: boolean
 * }>}
 *   `background` pour une invitation en ligne, `config` pour une carte ;
 *   `total` : modèles du catalogue entier ; `categories` : occasions qui ont
 *   au moins un modèle, dans l'ordre des filtres ; `failed` : la base n'a pas
 *   répondu, ce n'est pas un catalogue vide.
 */
export const getCatalog = cache(async (medium, wanted = null) => {
  const category = normalizeCategory(wanted);
  try {
    const where = await catalogWhere(medium);
    const [templates, groups] = await Promise.all([
      prisma.template.findMany({
        where: category ? { ...where, category } : where,
        select: CARD,
        orderBy: LATEST_FIRST,
      }),
      prisma.template.groupBy({ by: ["category"], where, _count: { _all: true } }),
    ]);
    const present = new Set(groups.map((group) => group.category));
    return {
      templates: templates.map(medium === "digital" ? onlineTemplate : paperTemplate).filter(Boolean),
      total: groups.reduce((sum, group) => sum + group._count._all, 0),
      category,
      categories: TEMPLATE_CATEGORIES.filter((key) => present.has(key)),
    };
  } catch (error) {
    // Une page publique s'affiche même si la base est indisponible.
    console.error(`Catalogue ${medium} indisponible :`, error.message);
    return { templates: [], total: 0, category, categories: [], failed: true };
  }
});

/**
 * Quels catalogues ont quelque chose à montrer : le menu et le pied de page
 * n'envoient pas vers une page vide. Sans réponse de la base, tous : le menu ne
 * doit pas se vider pour une coupure.
 *
 * @returns {Promise<{ digital: boolean, print: boolean, card: boolean }>}
 */
export const getOpenCatalogs = cache(async () => {
  try {
    const groups = await prisma.template.groupBy({
      by: ["medium"],
      where: PUBLIC_TEMPLATE_WHERE,
      _count: { _all: true },
    });
    const open = new Set(groups.map((group) => group.medium));
    return { digital: open.has("digital"), print: open.has("print"), card: open.has("card") };
  } catch (error) {
    console.error("Catalogues indisponibles :", error.message);
    return ALL_CATALOGS;
  }
});

/**
 * Une invitation en ligne par occasion, pour l'accueil. Sans leur contenu : il
 * se charge quand le visiteur en choisit une (/api/templates/[id]).
 *
 * @returns {Promise<Array<{ id: string, name: string, category: string }>>}
 */
export async function getOccasions() {
  try {
    const templates = await prisma.template.findMany({
      where: { ...(await catalogWhere("digital")), category: { not: null } },
      select: { id: true, name: true, category: true },
      orderBy: LATEST_FIRST,
    });
    return TEMPLATE_CATEGORIES.map((category) =>
      templates.find((template) => template.category === category),
    ).filter(Boolean);
  } catch (error) {
    console.error("Occasions indisponibles :", error.message);
    return [];
  }
}

/**
 * Un modèle public, pour sa page. Une seule lecture par requête, partagée
 * entre les métadonnées et la page.
 *
 * @param {string} [medium]  à préciser quand la page n'en montre qu'un genre
 * @returns {Promise<{ id: string, name: string, category: string|null, medium: string, config: object } | null>}
 *   null si le modèle n'existe pas, n'est pas public ou n'est pas lisible
 */
export const getPublicTemplate = cache(async (id, medium) => {
  if (typeof id !== "string" || id.length > 64) return null;
  const template = await prisma.template.findFirst({
    where: { id, ...PUBLIC_TEMPLATE_WHERE, ...(medium && { medium }) },
    select: { ...CARD, medium: true },
  });
  return template && template.medium !== "digital" ? paperTemplate(template) : template;
});

/**
 * Modèles publics, pour le sitemap. Une base indisponible ne doit pas
 * empêcher le sitemap de répondre.
 *
 * @returns {Promise<Array<{ id: string, medium: string, updatedAt: Date }>>}
 */
export async function getPublicTemplateIds() {
  try {
    return await prisma.template.findMany({
      where: PUBLIC_TEMPLATE_WHERE,
      select: { id: true, medium: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 200,
    });
  } catch (error) {
    console.error("Modèles publics indisponibles :", error.message);
    return [];
  }
}

/**
 * Modèles papier proposés dans l'espace d'un événement : publiés ou mis en
 * avant, coups de cœur d'abord.
 *
 * @returns {Promise<Array<{ id: string, name: string, category: string|null, config: object }>>}
 */
export async function getStationeryChoices() {
  try {
    const templates = await prisma.template.findMany({
      where: { ...PUBLIC_TEMPLATE_WHERE, medium: "print" },
      select: CARD,
      orderBy: [{ featured: "desc" }, ...LATEST_FIRST],
      take: 60,
    });
    return templates.map(paperTemplate).filter(Boolean);
  } catch (error) {
    console.error("Choix papier indisponible :", error.message);
    return [];
  }
}
