import Link from "next/link";
import { LogIn } from "lucide-react";

import ActivateForm from "@/components/auth/ActivateForm";
import AuthShell from "@/components/auth/AuthShell";
import InvitationUnavailable from "@/components/invitation/InvitationUnavailable";
import { Button } from "@/components/ui/button";
import { PASSWORD_MIN, findActivation } from "@/lib/auth/access";
import { getTranslations } from "@/lib/i18n/server";
import { SITE_NAME } from "@/lib/site";

/**
 * Activation d'un accès : la personne arrive par le lien que
 * l'administrateur lui a transmis (voir lib/auth/access.js) et choisit son
 * mot de passe. Le même lien sert après un mot de passe oublié.
 *
 * Ouvrir la page ne consomme pas le lien : WhatsApp le fait déjà pour
 * construire son aperçu. Seul le formulaire l'utilise.
 */

export async function generateMetadata() {
  const { t, locale } = await getTranslations();
  const title = t("activate.meta_title");
  const description = t("activate.meta_description");
  // Comme /templates : une page qui définit son propre `openGraph` ne reprend
  // pas d'elle-même l'image générale du site.
  const image = { url: "/opengraph-image", width: 1200, height: 630, alt: t("landing.meta.og_alt") };
  return {
    title,
    description,
    // Lien personnel : jamais indexé, et jamais transmis à un autre site.
    // Rien sur la personne ici : l'aperçu se voit dans la conversation.
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    openGraph: {
      title,
      description,
      type: "website",
      siteName: SITE_NAME,
      locale: locale === "fr" ? "fr_FR" : "en_US",
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function ActivatePage({ params }) {
  const { token } = await params;
  const { t } = await getTranslations();

  let user;
  try {
    user = await findActivation(token);
  } catch (error) {
    // La base n'a pas répondu : pas « lien expiré », la personne doit
    // pouvoir réessayer.
    console.error("[activate] Chargement impossible :", error.message);
    return <InvitationUnavailable />;
  }

  if (!user) {
    return (
      <AuthShell
        title={t("activate.invalid_title")}
        subtitle={t("activate.invalid_desc")}
        tagline={t("activate.tagline")}
      >
        <Button asChild size="lg" variant="outline" className="h-11 w-full">
          <Link href="/login">
            <LogIn />
            {t("nav.sign_in")}
          </Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t("activate.title")}
      subtitle={
        user.name
          ? t("activate.subtitle").replace("{name}", user.name)
          : t("activate.subtitle_unnamed")
      }
      tagline={t("activate.tagline")}
    >
      <ActivateForm token={token} email={user.email} minLength={PASSWORD_MIN} />
    </AuthShell>
  );
}
