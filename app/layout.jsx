import { Commissioner, Geist_Mono, Imbue, Pinyon_Script } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";

import { PALETTE } from "@/lib/brand/palette";
import { I18nProvider } from "@/lib/i18n/Context";
import { BASE_TEXTS, getLocale, getTexts, getTranslations } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

/**
 * Imbue porte les grands titres : une didone étroite, au trait de gravure. Son
 * axe optique affine les déliés à mesure que le corps grandit.
 */
const imbue = Imbue({
  subsets: ["latin"],
  variable: "--font-imbue",
  display: "swap",
  axes: ["opsz"],
});

/** Commissioner porte toute l'interface. */
const commissioner = Commissioner({
  subsets: ["latin"],
  variable: "--font-commissioner",
  display: "swap",
});

/** La plume, pour le prénom d'un invité : chargée seulement si elle sert. */
const pinyon = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pinyon",
  display: "swap",
  preload: false,
});

/** Les codes de billet et l'éditeur de code. */
const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
});

/**
 * Métadonnées par défaut, dans la langue du visiteur : celles de l'accueil.
 * Chaque page publique a les siennes (lib/seo.js) ; les pages privées ne sont
 * pas indexées (voir les layouts dashboard et admin).
 */
export async function generateMetadata() {
  const i18n = await getTranslations();
  const title = i18n.t("home.meta.title");

  return {
    ...pageMetadata(i18n, { title, description: i18n.t("home.meta.description") }),
    metadataBase: new URL(SITE_URL),
    title: {
      default: title,
      template: `%s · ${SITE_NAME}`,
    },
    applicationName: SITE_NAME,
    keywords: [
      "invitation en ligne",
      "faire-part",
      "invitation mariage",
      "RSVP",
      "gestion d'invités",
      "invitation WhatsApp",
      "online invitation",
    ],
    authors: [{ name: SITE_NAME }],
    formatDetection: { telephone: false },
    // Tirées du lotus vectoriel (design/icons.mjs).
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "48x48" },
        { url: "/icon.svg", type: "image/svg+xml" },
      ],
      apple: "/apple-icon.png",
    },
  };
}

export const viewport = {
  themeColor: PALETTE.night900,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={`${imbue.variable} ${commissioner.variable} ${pinyon.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <I18nProvider locale={locale} dictionary={getTexts(locale, BASE_TEXTS)}>
          {children}
          <Toaster />
          <Analytics />
        </I18nProvider>
      </body>
    </html>
  );
}
