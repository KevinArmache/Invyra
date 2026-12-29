import Link from "next/link";

import CatalogPage from "@/components/catalog/CatalogPage";
import RequestBand from "@/components/site/RequestBand";
import Steps from "@/components/site/Steps";
import PaperFacts from "@/components/stationery/PaperFacts";
import { getCatalog } from "@/lib/catalog/data";
import { catalogMetadata, catalogText } from "@/lib/catalog/seo";
import { getPricedTranslations } from "@/lib/pricing/data";
import { linkQrSvg } from "@/lib/qr-svg";
import { SITE_URL } from "@/lib/site";

/** Première valeur d'un paramètre d'URL (?category=a&category=b → "a"). */
const first = (value) => (Array.isArray(value) ? value[0] : value);

export async function generateMetadata({ searchParams }) {
  const { category } = await searchParams;
  const [catalog, i18n] = await Promise.all([
    getCatalog("print", first(category)),
    getPricedTranslations(),
  ]);
  return catalogMetadata("print", catalog, i18n);
}

/** Le catalogue des invitations papier, puis ce que comprend une commande. */
export default async function StationeryPage({ searchParams }) {
  const { category } = await searchParams;
  const [catalog, i18n, qr] = await Promise.all([
    getCatalog("print", first(category)),
    getPricedTranslations(),
    linkQrSvg(`${SITE_URL}/stationery`),
  ]);
  const { t } = i18n;
  const c = catalogText("print", i18n);

  return (
    <CatalogPage medium="print" catalog={catalog} qr={qr}>
      <PaperFacts t={t} />
      <Steps id="steps-title" title={t("stationery.steps.title")} items={t("stationery.steps.items")} />
      <RequestBand id="request-title" title={c("next")} text={c("next_text")}>
        <Link href="/#request">{t("site.request")}</Link>
      </RequestBand>
    </CatalogPage>
  );
}
