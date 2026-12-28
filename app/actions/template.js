"use server";

import { prisma } from "@/lib/prisma";
import { canAccessEvent, getSession } from "@/app/actions/auth";
import { validateTemplateConfig } from "@/lib/templates/validation";
import { normalizeCategory } from "@/lib/templates/categories";
import { validatePrintConfig } from "@/lib/print/config";

const TEMPLATE_STATUSES = ["draft", "in_progress", "completed"];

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

const MEDIUMS = ["digital", "print", "card"];

/**
 * Supports rendus par le moteur papier (lib/print/) : les invitations
 * papier et les cartes de visite (lib/cards/). Ils n'apparaissent dans la
 * galerie qu'avec le droit « template.manage ».
 */
const PAPER_MEDIUMS = ["print", "card"];

async function assertCanDesign(eventId) {
  if (!(await canAccessEvent(eventId, "event.design"))) throw new Error("Accès refusé");
}

// ──────────────────────────────────────────────
// User Custom Templates (Reusable)
// ──────────────────────────────────────────────
export async function saveUserTemplate(name, templateConfig, status, category) {
  const user = await getSession();
  if (!user) throw new Error("Unauthorized");
  assertCanManageTemplates(user);

  if (!name) throw new Error("Template name is required");

  const safeStatus = assertTemplateStatus(status);
  const config = validateTemplateConfig(templateConfig, { allowCode: true });

  const tmpl = await prisma.template.create({
    data: {
      userId: user.userId,
      name,
      status: safeStatus,
      category: normalizeCategory(category),
      config,
    },
  });

  return tmpl;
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
 * @returns {Promise<{ templates, total, page, pageCount, categories, totalAll }>}
 *   `categories` : `[{ key, count }]` des catégories qui ont au moins un
 *   modèle visible (pour les filtres) ; `totalAll` : modèles visibles sans
 *   filtre (pour distinguer « aucun modèle » de « aucun résultat »).
 */
export async function getTemplatesPage({ page = 1, category, query, medium } = {}) {
  const user = await getSession();
  if (!user) {
    return { templates: [], total: 0, page: 1, pageCount: 1, categories: [], totalAll: 0, medium: "digital" };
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
    total,
    page: current,
    pageCount,
    categories: groups
      .filter((group) => normalizeCategory(group.category))
      .map((group) => ({ key: group.category, count: group._count._all })),
    totalAll: groups.reduce((sum, group) => sum + group._count._all, 0),
    medium: safeMedium,
  };
}

export async function deleteTemplate(templateId) {
  assertCanManageTemplates(await getSession());

  const existing = await prisma.template.findFirst({
    where: { id: templateId, eventId: null },
    select: { id: true },
  });
  if (!existing) throw new Error("Modèle non trouvé");

  await prisma.$transaction(async (tx) => {
    // Detach event copies that still reference this source template
    // before deleting it to satisfy FK constraints in PostgreSQL.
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
}

export async function getUserTemplateById(templateId) {
  assertCanManageTemplates(await getSession());

  const tmpl = await prisma.template.findFirst({
    where: { id: templateId, eventId: null },
  });

  if (!tmpl) throw new Error("Modèle non trouvé");
  return tmpl;
}

export async function updateUserTemplate(templateId, name, templateConfig, status, category) {
  assertCanManageTemplates(await getSession());

  if (!name) throw new Error("Le nom du modèle est requis");

  const safeStatus = assertTemplateStatus(status);

  const existing = await prisma.template.findFirst({
    where: { id: templateId, eventId: null },
  });
  if (!existing) throw new Error("Modèle non trouvé");

  const config = validateTemplateConfig(templateConfig, {
    allowCode: true,
    base: existing.config,
  });

  const tmpl = await prisma.template.update({
    where: { id: templateId },
    data: {
      name,
      status: safeStatus,
      category: normalizeCategory(category),
      config,
    },
  });

  return tmpl;
}

/**
 * Enregistre un modèle papier de la galerie (lib/print/config.js), invitation
 * ou carte de visite. Ses faces sont du HTML et du CSS écrits à la main.
 */
export async function updatePrintTemplate(templateId, name, printConfig, status, category) {
  assertCanManageTemplates(await getSession());

  if (!name) throw new Error("Le nom du modèle est requis");

  const existing = await prisma.template.findFirst({
    where: { id: templateId, eventId: null, medium: { in: PAPER_MEDIUMS } },
    select: { id: true },
  });
  if (!existing) throw new Error("Modèle non trouvé");

  return prisma.template.update({
    where: { id: templateId },
    data: {
      name: String(name).trim().slice(0, 200),
      status: assertTemplateStatus(status),
      category: normalizeCategory(category),
      config: validatePrintConfig(printConfig),
    },
    select: { id: true },
  });
}

/**
 * Copie d'un modèle visible, au nom de l'utilisateur, en brouillon : c'est le
 * point de départ pour décliner un modèle pour un nouveau client.
 */
export async function duplicateTemplate(templateId) {
  const user = await getSession();
  if (!user) throw new Error("Unauthorized");
  assertCanManageTemplates(user);

  const source = await prisma.template.findFirst({
    where: { id: templateId, eventId: null, medium: { in: MEDIUMS } },
  });
  if (!source) throw new Error("Modèle non trouvé");

  // La copie est revalidée comme tout modèle écrit en base.
  const config =
    PAPER_MEDIUMS.includes(source.medium)
      ? validatePrintConfig(source.config)
      : validateTemplateConfig(source.config, { allowCode: true });

  return await prisma.template.create({
    data: {
      userId: user.userId,
      name: `${source.name} (copie)`.slice(0, 200),
      status: "draft",
      category: source.category,
      medium: source.medium,
      config,
    },
  });
}

/** Affiche ou retire un modèle de la vitrine de la page d'accueil, publique. */
export async function setTemplateFeatured(templateId, featured) {
  assertCanManageTemplates(await getSession());

  const existing = await prisma.template.findFirst({
    where: { id: templateId, eventId: null },
    select: { id: true },
  });
  if (!existing) throw new Error("Modèle non trouvé");

  return await prisma.template.update({
    where: { id: templateId },
    data: { featured: Boolean(featured) },
    select: { id: true, featured: true },
  });
}

// ──────────────────────────────────────────────
// Save the invitation of an event
// ──────────────────────────────────────────────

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
    if (!source) throw new Error("Modèle introuvable");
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
}

export async function assignTemplateToEvent(eventId, templateId) {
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
  if (!template) throw new Error("Modèle introuvable");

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
}
