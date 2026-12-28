import { prisma } from "@/lib/prisma";
import { getSession } from "@/app/actions/auth";
import { normalizePrintConfig, withPhotos } from "@/lib/print/config";
import { PRESS_SHEETS } from "@/lib/print/document";
import { renderPrintPdf } from "@/lib/print/render";
import { samplePrintEvent } from "@/lib/print/sample";
import { cardFromQuery, cardTokens, isEmptyCard, isImageDataUrl, normalizeCard } from "@/lib/cards/fields";
import { SAMPLE_CARD } from "@/lib/cards/sample";
import { cardQrSvg } from "@/lib/cards/vcard";
import { slugify } from "@/lib/pdf/filename";
import { linkQrSvg } from "@/lib/qr-svg";
import { getTranslations } from "@/lib/i18n/server";
import { SITE_URL } from "@/lib/site";

/**
 * Fichiers d'imprimerie d'un modèle papier de la galerie (invitation ou
 * carte de visite), brouillons compris, avec le droit « stationery.files » :
 *
 *   ?mode=print|proof          fichier HD ou bon à tirer filigrané
 *   ?layout=single|a4|a3|sra3  carte seule, ou planche de plusieurs cartes
 *   ?layer=main|foil|emboss|spot-uv   calque (fichier HD seulement)
 *
 * Invitation : données d'exemple, le fichier montre le modèle tel que
 * l'imprimeur le recevra.
 *
 * Carte de visite : les informations du client lues dans l'adresse
 * (?name=…&phone=…, voir lib/cards/fields.js), celles de l'exemple sinon.
 * En POST, le corps JSON `{ card, logo, photo }` ajoute le logo et la photo
 * du client (data URL) : ils ne tiennent pas dans une adresse.
 */

export const maxDuration = 60;

const MODES = ["proof", "print"];
const LAYERS = ["main", "foil", "emboss", "spot-uv"];

/** Corps JSON du POST : informations, logo et photo (~1,5 Mo chacun au plus). */
const MAX_BODY = 3_500_000;

/** `Response` 403 sans le droit de télécharger ces fichiers, sinon null. */
async function refusal() {
  const session = await getSession();
  return session?.permissions["stationery.files"]
    ? null
    : new Response("Forbidden", { status: 403 });
}

async function render(request, params, body = null) {
  const { id } = await params;
  const template = await prisma.template.findFirst({
    where: { id, eventId: null, medium: { in: ["print", "card"] } },
    select: { id: true, name: true, category: true, medium: true, config: true },
  });
  let config = normalizePrintConfig(template?.config);
  if (!template || !config) return new Response("Not found", { status: 404 });

  const query = new URL(request.url).searchParams;
  const mode = MODES.includes(query.get("mode")) ? query.get("mode") : "print";
  const layout = PRESS_SHEETS[query.get("layout")] ? query.get("layout") : "single";
  const layer = LAYERS.includes(query.get("layer")) ? query.get("layer") : "main";

  let event;
  let qr;
  if (template.medium === "card") {
    const fromClient = body ? normalizeCard(body.card) : cardFromQuery(query);
    const card = isEmptyCard(fromClient) ? SAMPLE_CARD : fromClient;
    const logo = isImageDataUrl(body?.logo) ? body.logo : "";
    if (isImageDataUrl(body?.photo)) config = withPhotos(config, [body.photo]);
    event = { tokens: cardTokens(card, { logo }) };
    qr = await cardQrSvg(card);
  } else {
    event = samplePrintEvent(template.category);
    qr = await linkQrSvg(`${SITE_URL}/stationery/${template.id}`);
  }

  const { t } = await getTranslations();
  let buffer;
  try {
    buffer = await renderPrintPdf({
      config,
      event,
      recipients: [{ guestName: "", qr }],
      mode,
      layout,
      layer,
      labels: {
        title: template.name,
        watermark: t("stationery.watermark"),
        sides: {
          recto: t("stationery.sides.recto"),
          verso: t("stationery.sides.verso"),
          outside: t("stationery.sides.outside"),
          inside: t("stationery.sides.inside"),
        },
      },
    });
  } catch (error) {
    console.error("[templates/print] Génération impossible :", error);
    return new Response("PDF generation failed", { status: 500 });
  }

  const name = [slugify(template.name), mode, layout, layer !== "main" ? layer : null]
    .filter(Boolean)
    .join("-");
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

export async function GET(request, { params }) {
  return (await refusal()) ?? render(request, params);
}

export async function POST(request, { params }) {
  // Le corps n'est lu qu'une fois le droit vérifié.
  const refused = await refusal();
  if (refused) return refused;
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY) return new Response("Payload too large", { status: 413 });
  let body;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return new Response("Payload too large", { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (!body || typeof body !== "object") return new Response("Bad request", { status: 400 });
  return render(request, params, body);
}
