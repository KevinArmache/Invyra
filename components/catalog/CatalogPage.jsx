import Link from "next/link";

import InvitationItem from "@/components/catalog/InvitationItem";
import PaperItem from "@/components/catalog/PaperItem";
import Choices from "@/components/common/Choices";
import LinkTabs from "@/components/common/LinkTabs";
import ReloadButton from "@/components/common/ReloadButton";
import HandCandle from "@/components/site/HandCandle";
import JsonLd from "@/components/site/JsonLd";
import PageBand from "@/components/site/PageBand";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { getOpenCatalogs } from "@/lib/catalog/data";
import { CATALOGS, catalogHref, publicTemplatePath } from "@/lib/catalog/mediums";
import { catalogGraph, catalogText } from "@/lib/catalog/seo";
import { dotted } from "@/lib/i18n/typography";
import { getPricedTranslations } from "@/lib/pricing/data";
import { mainPiece } from "@/lib/print/config";

/**
 * Un écran debout prend peu de place, une carte posée en demande plus. Une
 * colonne sur deux est décalée, comme des tables dans une salle : jamais des
 * rangées de cases.
 */
const GRIDS = {
  digital: {
    list: "grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-10 sm:gap-x-9 sm:gap-y-16 lg:gap-x-12 pt-10 lg:pt-14",
    item: "max-md:even:top-10 md:max-xl:nth-[3n+2]:top-16 xl:even:top-20",
  },
  paper: {
    list: "sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-12 lg:gap-x-14 lg:gap-y-16 pt-4",
    item: "sm:max-lg:even:top-16 lg:nth-[3n+2]:top-20",
  },
};

/**
 * Un catalogue public : les invitations en ligne, les invitations papier ou les
 * cartes de visite. Chaque modèle ouvre sa page ; aucun compte n'est demandé.
 *
 * @param {"digital"|"print"|"card"} props.medium
 * @param {object} props.catalog  retour de getCatalog
 * @param {string} [props.qr]  SVG du code d'exemple, pour les cartes
 * @param {React.ReactNode} [props.children]  la suite de la page
 */
export default async function CatalogPage({ medium, catalog, qr, children }) {
  const [i18n, open] = await Promise.all([getPricedTranslations(), getOpenCatalogs()]);
  const { t } = i18n;
  const c = catalogText(medium, i18n);
  const { page, scene } = CATALOGS[medium];
  const { templates, category, categories, total, failed } = catalog;
  const isPaper = medium !== "digital";
  const grid = GRIDS[isPaper ? "paper" : "digital"];

  const tabs = Object.keys(CATALOGS)
    .filter((key) => open[key] || key === medium)
    .map((key) => ({
      href: CATALOGS[key].path,
      label: t(`catalog.${key}.tab`),
      active: key === medium,
    }));

  return (
    <>
      <JsonLd graph={catalogGraph(medium, catalog, i18n)} />
      <SiteHeader current={page} />
      <main id="main">
        <PageBand scene={scene} title={c("title")} text={c("text")} />

        <section aria-label={c("title")} className="mx-auto max-w-[100rem] px-5 [--gutter:1.25rem] sm:px-8 lg:px-14">
          {tabs.length > 1 && <LinkTabs label={t("catalog.label")} items={tabs} />}
          {categories.length > 1 && (
            <Choices
              label={t("common.categories.label")}
              value={category ?? ""}
              scroll
              className="mt-7"
              options={["", ...categories].map((key) => ({
                value: key,
                label: t(`common.categories.${key || "all"}`),
                href: catalogHref(medium, key),
              }))}
            />
          )}

          {templates.length > 0 ? (
            <HandCandle className="pb-32 sm:pb-40">
              <ul className={`grid ${grid.list}`}>
                {templates.map((template) => (
                  <li key={template.id} className={`relative ${grid.item}`}>
                    <Link
                      href={publicTemplatePath(medium, template.id)}
                      className="group block outline-offset-8"
                    >
                      {isPaper ? (
                        <PaperItem template={template} medium={medium} qr={qr} />
                      ) : (
                        <InvitationItem template={template} />
                      )}
                      <h2 className="mt-5 text-base text-ink-50 transition-colors group-hover:text-flame sm:text-lg">
                        {template.name}
                      </h2>
                      <p className="mt-0.5 text-sm text-ink-300">{caption(template, medium, t)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </HandCandle>
          ) : failed ? (
            <div className="max-w-lg py-20">
              <p className="text-lg leading-relaxed text-pretty text-ink-100">{t("catalog.failed")}</p>
              <ReloadButton className="mt-7">{t("common.retry")}</ReloadButton>
            </div>
          ) : (
            <p className="max-w-lg py-20 text-lg leading-relaxed text-pretty text-ink-100">
              {total > 0 ? (
                <>
                  {t("catalog.none")}{" "}
                  <Link href={CATALOGS[medium].path} className="link">
                    {t("catalog.see_all")}
                  </Link>
                </>
              ) : (
                c("empty")
              )}
            </p>
          )}
        </section>

        {children}
      </main>
      <SiteFooter />
    </>
  );
}

/** Sous le nom : le format d'une carte, puis l'occasion. */
function caption(template, medium, t) {
  const format = medium !== "digital" && mainPiece(template.config).format;
  return dotted([
    format && t(`stationery.formats.${format.id}`),
    template.category && t(`common.categories.${template.category}`),
  ]);
}
