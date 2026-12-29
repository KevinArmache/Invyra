import { permanentRedirect } from "next/navigation";
import Link from "next/link";

import CatalogPage from "@/components/catalog/CatalogPage";
import RequestBand from "@/components/site/RequestBand";
import { getCatalog } from "@/lib/catalog/data";
import { catalogHref } from "@/lib/catalog/mediums";
import { catalogMetadata } from "@/lib/catalog/seo";
import { getTranslations } from "@/lib/i18n/server";
import { normalizeCategory } from "@/lib/templates/categories";

/** Première valeur d'un paramètre d'URL (?category=a&category=b → "a"). */
const first = (value) => (Array.isArray(value) ? value[0] : value);

export async function generateMetadata({ searchParams }) {
  const { category } = await searchParams;
  const [catalog, i18n] = await Promise.all([
    getCatalog("digital", first(category)),
    getTranslations(),
  ]);
  return catalogMetadata("digital", catalog, i18n);
}

/** Le catalogue des invitations en ligne. */
export default async function TemplatesPage({ searchParams }) {
  const { category, page } = await searchParams;
  // Le catalogue était paginé : les anciens liens « ?page=2 » mènent à la vue
  // complète.
  if (page !== undefined) {
    permanentRedirect(catalogHref("digital", normalizeCategory(first(category))));
  }

  const [catalog, { t }] = await Promise.all([
    getCatalog("digital", first(category)),
    getTranslations(),
  ]);

  return (
    <CatalogPage medium="digital" catalog={catalog}>
      <RequestBand id="request-title" title={t("catalog.digital.next")} text={t("catalog.digital.next_text")}>
        <Link href="/#request">{t("site.request")}</Link>
      </RequestBand>
    </CatalogPage>
  );
}
