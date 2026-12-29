/**
 * La galerie des modèles : états, supports et adresses. Module pur, lu par
 * les server actions, les pages et les composants.
 */

/** Avancement d'un modèle, dans l'ordre. */
export const TEMPLATE_STATUSES = ["draft", "in_progress", "completed"];

/** Invitation en ligne, invitation papier, carte de visite. */
export const TEMPLATE_MEDIUMS = ["digital", "print", "card"];

/**
 * Un modèle a une page publique, donc un lien à partager, quand il est
 * terminé ou mis en avant sur l'accueil (voir getPublicTemplate).
 */
export function isPublished(template) {
  return template.status === "completed" || Boolean(template.featured);
}

/**
 * Adresse de la galerie, avec son support, son filtre, sa recherche et sa
 * page. Les valeurs par défaut n'y figurent pas.
 */
export function templatesHref({ medium, category, query, page } = {}) {
  const search = new URLSearchParams();
  if (medium && medium !== "digital") search.set("medium", medium);
  if (category) search.set("category", category);
  if (query) search.set("q", query);
  if (page > 1) search.set("page", String(page));
  const suffix = search.toString();
  return `/dashboard/templates${suffix ? `?${suffix}` : ""}`;
}
