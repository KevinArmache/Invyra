import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import Lotus from "@/components/common/Lotus";
import { Button } from "@/components/ui/button";
import { getTranslations } from "@/lib/i18n/server";

/**
 * Élément introuvable dans l'espace connecté (événement supprimé, modèle
 * retiré…). Le menu reste en place : on repart de l'accueil.
 */
export default async function DashboardNotFound() {
  const { t } = await getTranslations();

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <Lotus className="w-20 text-ink-600" />
      <h1 className="display-3 mt-8 text-ink-50">{t("notfound.inside_title")}</h1>
      <p className="mt-4 max-w-md leading-relaxed text-pretty text-ink-300">
        {t("notfound.inside_desc")}
      </p>
      <Button asChild size="lg" className="mt-9">
        <Link href="/dashboard">
          <ArrowLeft aria-hidden="true" />
          {t("notfound.inside_back")}
        </Link>
      </Button>
    </div>
  );
}
