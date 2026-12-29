import Link from "next/link";

import ActivateForm from "@/components/auth/ActivateForm";
import AuthShell from "@/components/auth/AuthShell";
import Texts from "@/components/common/Texts";
import Unavailable from "@/components/site/Unavailable";
import { Button } from "@/components/ui/button";
import { PASSWORD_MIN, findActivation } from "@/lib/auth/access";
import { getTranslations } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";

/**
 * Activation d'un accès : la personne arrive par le lien que
 * l'administrateur lui a transmis (voir lib/auth/access.js) et choisit son
 * mot de passe. Le même lien sert après un mot de passe oublié.
 *
 * Ouvrir la page ne consomme pas le lien : WhatsApp le fait déjà pour
 * construire son aperçu. Seul le formulaire l'utilise.
 */

export async function generateMetadata() {
  const i18n = await getTranslations();
  return {
    ...pageMetadata(i18n, {
      title: i18n.t("activate.meta_title"),
      description: i18n.t("activate.meta_description"),
    }),
    // Lien personnel : jamais indexé, et jamais transmis à un autre site.
    // Rien sur la personne ici : l'aperçu se voit dans la conversation.
    robots: { index: false, follow: false },
    referrer: "no-referrer",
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
    return <Unavailable />;
  }

  if (!user) {
    return (
      <AuthShell
        title={t("activate.invalid_title")}
        subtitle={t("activate.invalid_desc")}
      >
        <Button asChild size="lg" className="w-full">
          <Link href="/login">{t("site.sign_in")}</Link>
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
      guest={user.name?.split(" ")[0]}
    >
      <Texts names={["login", "activate"]}>
        <ActivateForm token={token} email={user.email} minLength={PASSWORD_MIN} />
      </Texts>
    </AuthShell>
  );
}
