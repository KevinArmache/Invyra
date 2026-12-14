import { getPublicTemplateIds } from "@/lib/landing/data";
import { SITE_URL } from "@/lib/site";

/** Relu toutes les heures : un modèle publié y apparaît sans redéploiement. */
export const revalidate = 3600;

/** Collection publique de chaque support. */
const COLLECTION_PATH = {
  digital: "templates",
  print: "stationery",
  card: "business-cards",
};

/**
 * Pages publiques à indexer : l'accueil, les collections des modèles
 * (électroniques, papier, cartes de visite), l'inscription, la connexion et
 * la page de chaque modèle publié. Les invitations sont personnelles :
 * jamais ici.
 */
export default async function sitemap() {
  const lastModified = new Date();
  const templates = await getPublicTemplateIds();

  return [
    {
      url: `${SITE_URL}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/templates`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/stationery`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/business-cards`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...templates.map((template) => ({
      url: `${SITE_URL}/${COLLECTION_PATH[template.medium] ?? "templates"}/${template.id}`,
      lastModified: template.updatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    })),
    {
      url: `${SITE_URL}/register`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/login`,
      lastModified,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
