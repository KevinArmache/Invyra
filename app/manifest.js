import { PALETTE } from "@/lib/brand/palette";
import { getTranslations } from "@/lib/i18n/server";
import { SITE_NAME } from "@/lib/site";

/**
 * Manifeste : nom, couleurs et icônes quand le site est ajouté à l'écran
 * d'accueil. Il s'ouvre sur le tableau de bord, qui renvoie à la connexion
 * si besoin : ce sont les personnes de l'équipe qui l'installent.
 */
export default async function manifest() {
  const { t, locale } = await getTranslations();
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: t("home.meta.description"),
    start_url: "/dashboard",
    display: "standalone",
    background_color: PALETTE.night900,
    theme_color: PALETTE.night900,
    lang: locale,
    // Un carré plein, que chaque système découpe à sa forme (design/icons.mjs).
    icons: ["any", "maskable"].flatMap((purpose) =>
      [192, 512].map((size) => ({
        src: `/icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose,
      })),
    ),
  };
}
