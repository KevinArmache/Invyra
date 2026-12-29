import { getOpenCatalogs, getPublicTemplateIds } from "@/lib/catalog/data";
import { CATALOGS, publicTemplatePath } from "@/lib/catalog/mediums";
import { SITE_URL } from "@/lib/site";

/** Relu toutes les heures : un modèle publié y apparaît sans redéploiement. */
export const revalidate = 3600;

/**
 * Pages publiques à indexer : l'accueil, les catalogues qui ont des modèles,
 * la page de chaque modèle publié et la connexion. Les invitations sont
 * personnelles : jamais ici.
 */
export default async function sitemap() {
  const lastModified = new Date();
  const [open, templates] = await Promise.all([getOpenCatalogs(), getPublicTemplateIds()]);
  const page = (path, changeFrequency, priority, date = lastModified) => ({
    url: `${SITE_URL}${path}`,
    lastModified: date,
    changeFrequency,
    priority,
  });

  return [
    page("/", "weekly", 1),
    ...Object.entries(CATALOGS)
      .filter(([medium]) => open[medium])
      .map(([, { path }]) => page(path, "weekly", 0.8)),
    ...templates.map(({ id, medium, updatedAt }) =>
      page(publicTemplatePath(medium, id), "monthly", 0.7, updatedAt),
    ),
    page("/login", "yearly", 0.3),
  ];
}
