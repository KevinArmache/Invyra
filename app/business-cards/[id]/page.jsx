import { cache } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { auth } from "@/lib/auth/server";
import { getPublicBusinessCard } from "@/lib/landing/data";
import { getTemplateVotes } from "@/lib/templates/feedback";
import { normalizePrintConfig, printTemplateImage } from "@/lib/print/config";
import { cardFromQuery } from "@/lib/cards/fields";
import { getTranslations } from "@/lib/i18n/server";
import {
  BUSINESS_CARD_QUANTITIES,
  SITE_NAME,
  SITE_URL,
  businessCardPrice,
} from "@/lib/site";
import Navbar from "@/components/landing/Navbar";
import BusinessCardStudio from "@/components/cards/BusinessCardStudio";
import BusinessCardSteps from "@/components/cards/BusinessCardSteps";
import Footer from "@/components/landing/Footer";

/**
 * Modèle de carte de visite public, prêt pour la page : configuration
 * normalisée, ou null s'il n'existe pas, n'est pas public ou n'est pas
 * lisible.
 */
const loadTemplate = cache(async (id) => {
  const template = await getPublicBusinessCard(id);
  const config = normalizePrintConfig(template?.config);
  return template && config ? { ...template, config } : null;
});

export async function generateMetadata({ params }) {
  const { id } = await params;
  const [template, { t, locale }] = await Promise.all([loadTemplate(id), getTranslations()]);
  if (!template) return { title: t("notfound.meta_title"), robots: { index: false } };

  const title = t("business_cards.template_meta_title").replace("{name}", template.name);
  const description = t("business_cards.template_meta_description").replace("{name}", template.name);
  const path = `/business-cards/${template.id}`;
  // La photo du modèle s'il en a une, sinon l'image de la section.
  const photo = printTemplateImage(template.config);
  const image = photo
    ? { url: photo, alt: template.name }
    : { url: "/business-cards/opengraph-image", width: 1200, height: 630, alt: t("business_cards.og_alt") };

  return {
    title,
    description,
    // Les paramètres (informations d'un client) ne font pas une autre page.
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      type: "website",
      siteName: SITE_NAME,
      locale: locale === "fr" ? "fr_FR" : "en_US",
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

function structuredData(t, template, votes, locale) {
  const url = `${SITE_URL}/business-cards/${template.id}`;
  const image = printTemplateImage(template.config) ?? `${SITE_URL}/business-cards/opengraph-image`;
  // Offres seulement quand les prix sont fixés (lib/site.js).
  const offers = BUSINESS_CARD_QUANTITIES.map((quantity) => ({ quantity, price: businessCardPrice(quantity) }))
    .filter((offer) => offer.price)
    .map((offer) => ({
      "@type": "Offer",
      url,
      price: String(offer.price),
      priceCurrency: "USD",
      eligibleQuantity: { "@type": "QuantitativeValue", value: offer.quantity, unitText: "cartes" },
      seller: { "@id": `${SITE_URL}/#organization` },
    }));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${url}#product`,
        url,
        name: t("business_cards.template_meta_title").replace("{name}", template.name),
        description: t("business_cards.template_meta_description").replace("{name}", template.name),
        image,
        category: t("business_cards.breadcrumb"),
        brand: { "@id": `${SITE_URL}/#organization` },
        inLanguage: locale === "fr" ? "fr-FR" : "en-US",
        ...(offers.length > 0 && { offers }),
        interactionStatistic: [
          {
            "@type": "InteractionCounter",
            interactionType: "https://schema.org/LikeAction",
            userInteractionCount: votes.likes,
          },
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t("templates_page.breadcrumb_home"), item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: t("business_cards.breadcrumb"), item: `${SITE_URL}/business-cards` },
          { "@type": "ListItem", position: 3, name: template.name, item: url },
        ],
      },
    ],
  };
}

/**
 * Page publique d'un modèle de carte de visite : personnalisation en
 * direct et commande sur WhatsApp. Les paramètres de l'adresse (name,
 * phone…) préremplissent la carte : le lien envoyé avec la commande rouvre
 * la carte du client. Aucun compte n'est requis ; il en faut un pour voter.
 */
export default async function BusinessCardTemplatePage({ params, searchParams }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [template, session, { t, locale }] = await Promise.all([
    loadTemplate(id),
    auth.api.getSession({ headers: await headers() }),
    getTranslations(),
  ]);
  if (!template) notFound();

  const viewer =
    session?.user && !session.user.suspended
      ? { userId: session.user.id, role: session.user.role ?? "user" }
      : null;
  const votes = await getTemplateVotes(template.id, viewer);
  const jsonLd = JSON.stringify(structuredData(t, template, votes, locale)).replace(/</g, "\\u003c");

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Navbar
        isAuthenticated={Boolean(session?.user)}
        hasShowcase
        hasStationery
        hasBusinessCards
        current="business-cards"
      />
      <main id="main">
        <BusinessCardStudio
          template={{ id: template.id, name: template.name, config: template.config }}
          initialCard={cardFromQuery(query)}
          votes={{ likes: votes.likes, dislikes: votes.dislikes, myVote: votes.myVote }}
          isAuthenticated={Boolean(viewer)}
          isAdmin={viewer?.role === "admin"}
          pageUrl={`${SITE_URL}/business-cards/${template.id}`}
        />
        <BusinessCardSteps />
      </main>
      <Footer isAuthenticated={Boolean(session?.user)} hasShowcase hasCollection hasStationery hasBusinessCards />
    </>
  );
}
