import { getPublicTemplate } from "@/lib/catalog/data";

/**
 * Une invitation en ligne de la galerie, pour l'accueil : elle n'est chargée
 * que lorsque le visiteur la choisit. Seuls les modèles publics répondent,
 * comme sur leur page (/templates/[id]).
 */
export async function GET(request, { params }) {
  const { id } = await params;
  const template = await getPublicTemplate(id, "digital");
  if (!template) return Response.json({ error: "NOT_FOUND" }, { status: 404 });
  return Response.json(
    { id: template.id, name: template.name, config: template.config },
    { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
