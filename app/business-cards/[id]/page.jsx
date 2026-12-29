import { notFound } from "next/navigation";

import { getSession } from "@/app/actions/auth";
import BusinessCardStudio from "@/components/cards/BusinessCardStudio";
import CustomCardBand from "@/components/cards/CustomCardBand";
import Texts from "@/components/common/Texts";
import BackLink from "@/components/site/BackLink";
import JsonLd from "@/components/site/JsonLd";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import Steps from "@/components/site/Steps";
import { cardFromQuery } from "@/lib/cards/fields";
import { getPublicTemplate } from "@/lib/catalog/data";
import { CATALOGS, publicTemplatePath } from "@/lib/catalog/mediums";
import { catalogText, templateGraph, templateMetadata } from "@/lib/catalog/seo";
import { getPricedTranslations } from "@/lib/pricing/data";
import { printTemplateImage } from "@/lib/print/config";
import { shareImage } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const [template, i18n] = await Promise.all([
    getPublicTemplate(id, "card"),
    getPricedTranslations(),
  ]);
  return templateMetadata("card", template, i18n, printTemplateImage(template?.config));
}

/** Une offre par quantité, sauf celles qui sont sur devis. */
function lotOffers(cards, url) {
  return cards
    .filter(({ price }) => price !== null)
    .map(({ quantity, price }) => ({
      "@type": "Offer",
      url,
      price: String(price),
      priceCurrency: "USD",
      eligibleQuantity: { "@type": "QuantitativeValue", value: quantity },
      seller: { "@id": `${SITE_URL}/#organization` },
    }));
}

/**
 * La page d'une carte de visite. Les paramètres de l'adresse (name, phone…)
 * préremplissent la carte : le lien envoyé avec la commande rouvre celle du
 * client. Aucun compte n'est demandé.
 */
export default async function BusinessCardTemplatePage({ params, searchParams }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const [template, viewer, i18n] = await Promise.all([
    getPublicTemplate(id, "card"),
    getSession(),
    getPricedTranslations(),
  ]);
  if (!template) notFound();

  const { t, prices } = i18n;
  const pageUrl = `${SITE_URL}${publicTemplatePath("card", id)}`;
  const offers = lotOffers(prices.cards, pageUrl);
  const details = {
    "@type": "Product",
    image:
      printTemplateImage(template.config) ??
      `${SITE_URL}${shareImage(CATALOGS.card.page).url}`,
    brand: { "@id": `${SITE_URL}/#organization` },
    ...(offers.length > 0 && { offers }),
  };

  return (
    <>
      <JsonLd graph={templateGraph("card", template, i18n, details)} />
      <SiteHeader current={CATALOGS.card.page} />
      <main id="main">
        <section
          aria-labelledby="page-title"
          className="mx-auto max-w-[100rem] px-5 pt-24 pb-16 sm:px-8 lg:px-14 lg:pb-24"
        >
          <BackLink href={CATALOGS.card.path} className="mb-6">
            {catalogText("card", i18n)("title")}
          </BackLink>
          <Texts names={["stationery", "business_cards"]}>
            <BusinessCardStudio
              template={{ id: template.id, name: template.name, config: template.config }}
              initialCard={cardFromQuery(query)}
              canDownloadFiles={Boolean(viewer?.permissions["stationery.files"])}
              pageUrl={pageUrl}
              lots={prices.cards}
            />
          </Texts>
        </section>
        <div className="border-t border-ink-700">
          <Steps
            id="steps-title"
            title={t("business_cards.steps.title")}
            items={t("business_cards.steps.items")}
          />
        </div>
        <CustomCardBand t={t} />
      </main>
      <SiteFooter />
    </>
  );
}
