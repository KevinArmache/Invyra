import Texts from "@/components/common/Texts";
import Arrival from "@/components/home/Arrival";
import Envelope from "@/components/home/Envelope";
import Faq from "@/components/home/Faq";
import Finale from "@/components/home/Finale";
import Memories from "@/components/home/Memories";
import Opening from "@/components/home/Opening";
import Paper from "@/components/home/Paper";
import Replies from "@/components/home/Replies";
import Request from "@/components/home/Request";
import Scene from "@/components/home/Scene";
import Story from "@/components/home/Story";
import JsonLd from "@/components/site/JsonLd";
import SiteHeader from "@/components/site/SiteHeader";
import { getOccasions, getOpenCatalogs } from "@/lib/catalog/data";
import { getBookedDates, todayKey } from "@/lib/events/booked-dates";
import { faqItems } from "@/lib/home/faq";
import { LOCALES } from "@/lib/i18n/config";
import { getTranslations } from "@/lib/i18n/server";
import { invitationOffer, pageMetadata } from "@/lib/seo";
import {
  DIGITAL_PRICE_USD,
  PRINT_MIN_QUANTITY,
  PRINT_PRICE_USD,
  SITE_NAME,
  SITE_URL,
  WHATSAPP_URL,
} from "@/lib/site";

export async function generateMetadata() {
  const i18n = await getTranslations();
  return pageMetadata(i18n, {
    title: i18n.t("home.meta.title"),
    fullTitle: true,
    description: i18n.t("home.meta.description"),
    path: "/",
  });
}

/**
 * Données structurées : l'organisation, le site, le service et sa FAQ. Les
 * offres reprennent les vrais prix.
 */
function graph(t, questions) {
  const description = t("home.meta.description");
  const organization = `${SITE_URL}/#organization`;
  return [
    {
      "@type": "Organization",
      "@id": organization,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/logo.png`,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer service",
        url: WHATSAPP_URL,
        availableLanguage: LOCALES,
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description,
      publisher: { "@id": organization },
    },
    {
      "@type": "Service",
      name: SITE_NAME,
      url: SITE_URL,
      description,
      provider: { "@id": organization },
      offers: [
        invitationOffer({
          name: t("home.request.digital"),
          description: t("home.request.digital_text"),
          price: DIGITAL_PRICE_USD,
        }),
        invitationOffer({
          name: t("home.request.print"),
          description: t("home.request.print_text"),
          price: PRINT_PRICE_USD,
          minimum: PRINT_MIN_QUANTITY,
        }),
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: questions.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ];
}

/**
 * L'accueil : une soirée en huit scènes, de l'enveloppe au lotus. Chaque
 * chose que fait Invyra y a sa scène. Voir components/home/Story.jsx pour la
 * 3D et le défilement, lib/home/story.js pour le déroulé.
 */
export default async function HomePage() {
  const [occasions, catalogs, booked, i18n] = await Promise.all([
    getOccasions(),
    getOpenCatalogs(),
    getBookedDates(),
    getTranslations(),
  ]);
  const { t } = i18n;
  const questions = faqItems(i18n);

  return (
    <>
      <JsonLd graph={graph(t, questions)} />
      <SiteHeader current="home" />
      <Texts names={["home"]}>
        <Story>
          <main id="main">
            <Envelope t={t} />
            <Opening occasions={occasions} />
            <Replies />
            <Arrival />
            <Paper t={t} catalogs={catalogs} />
            <Memories t={t} />
            <Scene
              id="request"
              className="gap-14 upright:pt-28 lg:grid lg:grid-cols-[minmax(0,38rem)_minmax(0,1fr)] lg:items-start lg:gap-20 lg:py-[16svh]"
            >
              <Request today={todayKey()} booked={booked} hasPaper={catalogs.print} />
              <Faq title={t("home.faq.title")} items={questions} />
            </Scene>
            <Finale t={t} />
          </main>
        </Story>
      </Texts>
    </>
  );
}
