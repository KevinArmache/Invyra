"use server";

import { prisma } from "@/lib/prisma";
import { canAccessEvent, getSession } from "@/app/actions/auth";
import { validateTemplateConfig } from "@/lib/templates/validation";
import { normalizeCategory } from "@/lib/templates/categories";
import { TEMPLATE_MEDIUMS, TEMPLATE_STATUSES } from "@/lib/templates/gallery";
import { validatePrintConfig } from "@/lib/print/config";
import { Refusal, refusable } from "@/lib/refusal";

/** Modèles par page dans la galerie (/dashboard/templates). */
const TEMPLATES_PAGE_SIZE = 8;

function assertTemplateStatus(value) {
  if (value == null || value === "") return "draft";
  if (!TEMPLATE_STATUSES.includes(value)) {
    throw new Error(
      `Statut invalide. Valeurs autorisées : ${TEMPLATE_STATUSES.join(", ")}`
    );
  }
  return value;
}

/**
 * Les modèles réutilisables de la galerie demandent le droit
 * « template.manage », qui permet aussi d'écrire du code. Sans lui, un éditeur
 * choisit un modèle puis personnalise la copie propre à l'événement.
 */
function assertCanManageTemplates(session) {
  if (!session?.permissions["template.manage"]) throw new Error("Accès refusé");
}

/**
 * Modèles réutilisables visibles par tout utilisateur connecté : toute la
 * galerie, quel que soit le statut. Les copies propres aux événements
 * (eventId) en sont exclues : elles portent les textes d'un client.
 *
 * Seulement les invitations électroniques : un modèle papier (medium
 * "print", voir lib/print/) ne peut pas devenir l'invitation en ligne d'un
 * événement. Les modèles papier ont leurs propres requêtes.
 */
const VISIBLE_TEMPLATES_WHERE = { eventId: null, medium: "digital" };

/**
 * Supports rendus par le moteur papier (lib/print/) : les invitations
 * papier et les cartes de visite (lib/cards/). Ils n'apparaissent dans la
 * galerie qu'avec le droit « template.manage ».
 */
const PAPER_MEDIUMS = ["print", "card"];

async function assertCanDesign(eventId) {
  if (!(await canAccessEvent(eventId, "event.design"))) throw new Error("Accès refusé");
}

function requireName(value) {
  const name = String(value ?? "").trim().slice(0, 200);
  if (!name) throw new Refusal("template_name");
  return name;
}

/** Le modèle est encore dans la galerie : quelqu'un a pu le supprimer. */
async function requireGalleryTemplate(id, where = {}) {
  const found = await prisma.template.findFirst({
    where: { id, eventId: null, ...where },
    select: { id: true },
  });
  if (!found) throw new Refusal("template_gone");
}

// ─── Modèles de la galerie ──────────────────────────────────────────────────

/** Crée un modèle d'invitation en ligne. */
export async function saveUserTemplate(name, templateConfig, status, category) {
  return refusable(async () => {
    const user = await getSession();
    if (!user) throw new Error("Unauthorized");
    assertCanManageTemplates(user);

    return prisma.template.create({
      data: {
        userId: user.userId,
        name: requireName(name),
        status: assertTemplateStatus(status),
        category: normalizeCategory(category),
        config: validateTemplateConfig(templateConfig, { allowCode: true }),
      },
      select: { id: true },
    });
  });
}

/** Tous les modèles visibles (choix du modèle d'un événement). */
export async function getTemplates() {
  const user = await getSession();
  if (!user) return [];

  return await prisma.template.findMany({
    where: VISIBLE_TEMPLATES_WHERE,
    include: {
      _count: {
        select: {
          eventCopies: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Une page de la galerie des modèles, filtrée par catégorie et par nom.
 *
 * Chaque carte embarque la config complète du modèle (jusqu'à plusieurs
 * centaines de Ko de HTML pour un modèle code) : on n'envoie au navigateur que
 * celles de la page affichée.
 *
 * @param {object} options
 * @param {number} [options.page=1]
 * @param {string} [options.category]  clé de catégorie ; absente = toutes
 * @param {string} [options.query]     recherche dans le nom
 * @param {string} [options.medium]    support ; « digital » sans le droit de
 *   gérer les modèles
 * @returns {Promise<{ templates, page, pageCount, categories, totalAll, medium, category, query }>}
 *   `categories` : `[{ key, count }]` des catégories qui ont au moins un
 *   modèle visible (pour les filtres) ; `totalAll` : modèles visibles sans
 *   filtre (pour distinguer « aucun modèle » de « aucun résultat ») ;
 *   `medium`, `category`, `query` : le filtre réellement appliqué.
 */
export async function getTemplatesPage({ page = 1, category, query, medium } = {}) {
  const user = await getSession();
  if (!user) {
    return {
      templates: [],
      page: 1,
      pageCount: 1,
      categories: [],
      totalAll: 0,
      medium: "digital",
      category: "",
      query: "",
    };
  }

  const safeMedium =
    PAPER_MEDIUMS.includes(medium) && user.permissions["template.manage"] ? medium : "digital";
  const visible = { ...VISIBLE_TEMPLATES_WHERE, medium: safeMedium };
  const safeCategory = normalizeCategory(category);
  const search = typeof query === "string" ? query.trim().slice(0, 100) : "";
  const where = {
    AND: [
      visible,
      ...(safeCategory ? [{ category: safeCategory }] : []),
      ...(search ? [{ name: { contains: search, mode: "insensitive" } }] : []),
    ],
  };

  const [total, groups] = await Promise.all([
    prisma.template.count({ where }),
    prisma.template.groupBy({
      by: ["category"],
      where: visible,
      _count: { _all: true },
    }),
  ]);

  const pageCount = Math.max(1, Math.ceil(total / TEMPLATES_PAGE_SIZE));
  const current = Math.min(Math.max(1, Math.floor(Number(page)) || 1), pageCount);

  const templates = await prisma.template.findMany({
    where,
    include: { _count: { select: { eventCopies: true } } },
    orderBy: { createdAt: "desc" },
    skip: (current - 1) * TEMPLATES_PAGE_SIZE,
    take: TEMPLATES_PAGE_SIZE,
  });

  return {
    templates,
    page: current,
    pageCount,
    categories: groups
      .filter((group) => normalizeCategory(group.category))
      .map((group) => ({ key: group.category, count: group._count._all })),
    totalAll: groups.reduce((sum, group) => sum + group._count._all, 0),
    medium: safeMedium,
    category: safeCategory ?? "",
    query: search,
  };
}

/** Supprime un modèle ; les événements gardent leur copie. */
export async function deleteTemplate(templateId) {
  return refusable(async () => {
    assertCanManageTemplates(await getSession());

    await requireGalleryTemplate(templateId);

    await prisma.$transaction(async (tx) => {
      // Les copies des événements ne pointent plus vers ce modèle : la clé
      // étrangère interdirait sinon de le supprimer.
      await tx.template.updateMany({
        where: { sourceTemplateId: templateId },
        data: { sourceTemplateId: null },
      });

      await tx.template.deleteMany({
        where: {
          id: templateId,
          eventId: null,
        },
      });
    });

    return { success: true };
  });
}

/** Un modèle à modifier, code compris, ou null : inconnu, ou droit absent. */
export async function getUserTemplateById(templateId) {
  const session = await getSession();
  if (!session?.permissions["template.manage"]) return null;

  return prisma.template.findFirst({
    where: { id: String(templateId ?? ""), eventId: null },
  });
}

/** Enregistre un modèle d'invitation en ligne. */
export async function updateUserTemplate(templateId, name, templateConfig, status, category) {
  return refusable(async () => {
    assertCanManageTemplates(await getSession());

    await requireGalleryTemplate(templateId, { medium: "digital" });

    return prisma.template.update({
      where: { id: templateId },
      data: {
        name: requireName(name),
        status: assertTemplateStatus(status),
        category: normalizeCategory(category),
        config: validateTemplateConfig(templateConfig, { allowCode: true }),
      },
      select: { id: true },
    });
  });
}

/**
 * Enregistre un modèle papier de la galerie (lib/print/config.js), invitation
 * ou carte de visite. Ses faces sont du HTML et du CSS écrits à la main.
 */
export async function updatePrintTemplate(templateId, name, printConfig, status, category) {
  return refusable(async () => {
    assertCanManageTemplates(await getSession());

    await requireGalleryTemplate(templateId, { medium: { in: PAPER_MEDIUMS } });

    return prisma.template.update({
      where: { id: templateId },
      data: {
        name: requireName(name),
        status: assertTemplateStatus(status),
        category: normalizeCategory(category),
        config: validatePrintConfig(printConfig),
      },
      select: { id: true },
    });
  });
}

/**
 * Copie d'un modèle visible, au nom de l'utilisateur, en brouillon : c'est le
 * point de départ pour décliner un modèle pour un nouveau client.
 */
export async function duplicateTemplate(templateId) {
  return refusable(async () => {
    const user = await getSession();
    if (!user) throw new Error("Unauthorized");
    assertCanManageTemplates(user);

    const source = await prisma.template.findFirst({
      where: { id: templateId, eventId: null, medium: { in: TEMPLATE_MEDIUMS } },
    });
    if (!source) throw new Refusal("template_gone");

    // La copie est revalidée comme tout modèle écrit en base.
    const config = PAPER_MEDIUMS.includes(source.medium)
      ? validatePrintConfig(source.config)
      : validateTemplateConfig(source.config, { allowCode: true });

    return prisma.template.create({
      data: {
        userId: user.userId,
        name: `${source.name} (copie)`.slice(0, 200),
        status: "draft",
        category: source.category,
        medium: source.medium,
        config,
      },
      select: { id: true },
    });
  });
}

/** Affiche ou retire un modèle de la vitrine de la page d'accueil, publique. */
export async function setTemplateFeatured(templateId, featured) {
  return refusable(async () => {
    assertCanManageTemplates(await getSession());

    await requireGalleryTemplate(templateId);

    return prisma.template.update({
      where: { id: templateId },
      data: { featured: Boolean(featured) },
      select: { id: true, featured: true },
    });
  });
}

// ─── Invitation d'un événement ──────────────────────────────────────────────

/**
 * Enregistre l'invitation d'un événement (sa copie de modèle).
 *
 * @param {string} eventId
 * @param {object} template  config à enregistrer
 * @param {string} [sourceTemplateId]  modèle de la galerie dont on part, s'il
 *   vient d'être choisi. Sans le droit « template.manage », le code envoyé
 *   doit être celui du modèle en base, textes, images, liens et couleurs mis
 *   à part (voir isVisualEdit).
 */
export async function saveTemplate(eventId, template, sourceTemplateId) {
  return refusable(async () => {
    const user = await getSession();
    if (!user) throw new Error("Unauthorized");
    await assertCanDesign(eventId);

    const event = await prisma.event.findFirst({
      where: { id: eventId },
      include: { templateCopy: true },
    });
    if (!event) throw new Error("Event not found");

    let source = null;
    if (sourceTemplateId) {
      source = await prisma.template.findFirst({
        where: { id: sourceTemplateId, ...VISIBLE_TEMPLATES_WHERE },
      });
      if (!source) throw new Refusal("template_gone");
    }

    // Écrire du code demande le droit « template.manage ». Sans lui, un template
    // code n'est accepté que s'il ne diffère du code en base (modèle choisi,
    // sinon la copie actuelle) que par ses textes, images, liens et couleurs :
    // c'est ce que produit l'éditeur visuel. Réglages d'ouverture et musique
    // sont des données, validées comme telles.
    const base =
      source?.config ??
      event.templateCopy?.config ??
      event.invitationTemplate ??
      null;
    const config = validateTemplateConfig(template, {
      allowCode: user.permissions["template.manage"],
      base,
    });

    const data = {
      config,
      ...(source && {
        sourceTemplateId: source.id,
        name: `${source.name} (copie - ${event.title})`,
      }),
    };

    if (event.templateCopy) {
      await prisma.template.update({
        where: { id: event.templateCopy.id },
        data,
      });
    } else {
      await prisma.template.create({
        data: {
          userId: event.userId,
          eventId: event.id,
          name: `Copie de ${event.title}`,
          ...data,
        },
      });
    }

    return { success: true };
  });
}

/** Donne à un événement une copie du modèle choisi, telle quelle. */
export async function assignTemplateToEvent(eventId, templateId) {
  return refusable(async () => {
    const user = await getSession();
    if (!user) throw new Error("Unauthorized");
    await assertCanDesign(eventId);

    const event = await prisma.event.findFirst({
      where: { id: eventId },
      include: { templateCopy: true },
    });
    if (!event) throw new Error("Event not found");

    const template = await prisma.template.findFirst({
      where: { id: templateId, ...VISIBLE_TEMPLATES_WHERE },
    });
    if (!template) throw new Refusal("template_gone");

    await prisma.$transaction(async (tx) => {
      if (event.templateCopy) {
        await tx.template.delete({
          where: { id: event.templateCopy.id },
        });
      }

      await tx.template.create({
        data: {
          userId: event.userId,
          eventId: event.id,
          sourceTemplateId: template.id,
          name: `${template.name} (copie - ${event.title})`,
          config: template.config,
        },
      });
    });

    return { success: true, template: template.config };
  });
}
