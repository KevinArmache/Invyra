import CustomCardBand from "@/components/cards/CustomCardBand";
import CatalogPage from "@/components/catalog/CatalogPage";
import Steps from "@/components/site/Steps";
import { SAMPLE_CARD } from "@/lib/cards/sample";
import { cardQrSvg } from "@/lib/cards/vcard";
import { getCatalog } from "@/lib/catalog/data";
import { catalogMetadata } from "@/lib/catalog/seo";
import { getTranslations } from "@/lib/i18n/server";
import { getPricedTranslations } from "@/lib/pricing/data";

export async function generateMetadata() {
  const [catalog, i18n] = await Promise.all([getCatalog("card"), getPricedTranslations()]);
  return catalogMetadata("card", catalog, i18n);
}

/** Le catalogue des cartes de visite, puis le déroulé d'une commande. */
export default async function BusinessCardsPage() {
  const [catalog, qr, { t }] = await Promise.all([
    getCatalog("card"),
    cardQrSvg(SAMPLE_CARD),
    getTranslations(),
  ]);

  return (
    <CatalogPage medium="card" catalog={catalog} qr={qr}>
      <Steps
        id="steps-title"
        title={t("business_cards.steps.title")}
        items={t("business_cards.steps.items")}
      />
      <CustomCardBand t={t} />
    </CatalogPage>
  );
}
