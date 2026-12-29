import { notFound } from "next/navigation";
import Link from "next/link";

import { getSession } from "@/app/actions/auth";
import Texts from "@/components/common/Texts";
import BackLink from "@/components/site/BackLink";
import JsonLd from "@/components/site/JsonLd";
import RequestBand from "@/components/site/RequestBand";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import Steps from "@/components/site/Steps";
import StationeryStudio from "@/components/stationery/StationeryStudio";
import { getPublicTemplate } from "@/lib/catalog/data";
import { CATALOGS, publicTemplatePath } from "@/lib/catalog/mediums";
import { catalogText, templateGraph, templateMetadata } from "@/lib/catalog/seo";
import { getPricedTranslations } from "@/lib/pricing/data";
import { printTemplateImage } from "@/lib/print/config";
import { samplePrintEvent } from "@/lib/print/sample";
import { linkQrSvg } from "@/lib/qr-svg";
import { invitationOffer } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const [template, i18n] = await Promise.all([
    getPublicTemplate(id, "print"),
    getPricedTranslations(),
  ]);
  return templateMetadata("print", template, i18n, printTemplateImage(template?.config));
}

/** La page d'une invitation papier. Aucun compte n'est demandé. */
export default async function StationeryTemplatePage({ params }) {
  const { id } = await params;
  const [template, viewer, i18n] = await Promise.all([
    getPublicTemplate(id, "print"),
    getSession(),
    getPricedTranslations(),
  ]);
  if (!template) notFound();

  const { t, prices } = i18n;
  const c = catalogText("print", i18n);
  const pageUrl = `${SITE_URL}${publicTemplatePath("print", id)}`;
  const image = printTemplateImage(template.config);
  const offer = invitationOffer({
    url: pageUrl,
    seller: { "@id": `${SITE_URL}/#organization` },
    ...prices.print,
  });
  const details = { ...(image && { image }), ...(offer && { offers: offer }) };

  return (
    <>
      <JsonLd graph={templateGraph("print", template, i18n, details)} />
      <SiteHeader current={CATALOGS.print.page} />
      <main id="main">
        <section
          aria-labelledby="page-title"
          className="mx-auto max-w-[100rem] px-5 pt-24 pb-16 sm:px-8 lg:px-14 lg:pb-24"
        >
          <BackLink href={CATALOGS.print.path} className="mb-6">
            {c("title")}
          </BackLink>
          <Texts names={["stationery"]}>
            <StationeryStudio
              template={{
                id: template.id,
                name: template.name,
                category: template.category,
                config: template.config,
              }}
              event={samplePrintEvent(template.category)}
              qr={await linkQrSvg(pageUrl)}
              canCreate={Boolean(viewer?.permissions["event.create"])}
              pageUrl={pageUrl}
              prices={prices}
            />
          </Texts>
        </section>
        <div className="border-t border-ink-700">
          <Steps
            id="steps-title"
            title={t("stationery.steps.title")}
            items={t("stationery.steps.items")}
          />
        </div>
        <RequestBand id="request-title" title={c("next")} text={c("next_text")}>
          <Link href="/#request">{t("site.request")}</Link>
        </RequestBand>
      </main>
      <SiteFooter />
    </>
  );
}
