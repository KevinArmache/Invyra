"use client";

import { useEffect } from "react";
import { RotateCw } from "lucide-react";

import Lotus from "@/components/common/Lotus";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Attrape les erreurs de rendu de l'espace connecté. Le message brut n'est pas
 * affiché : il peut contenir des détails de base de données. `digest` permet
 * de retrouver la trace complète dans les journaux du serveur. `retry`
 * redemande la page au serveur ; `reset` ne ferait que réafficher l'erreur.
 */
export default function DashboardError({ error, retry }) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
      <Lotus className="w-20 text-negative" />
      <h1 className="display-3 mt-8 text-ink-50">{t("common.unavailable_title")}</h1>
      <p className="mt-4 max-w-md leading-relaxed text-pretty text-ink-300">
        {t("common.error_desc")}
      </p>
      {error?.digest && (
        <p className="mt-4 font-mono text-xs text-ink-400">
          {t("portal.error.reference")} {error.digest}
        </p>
      )}
      <Button onClick={() => retry()} size="lg" className="mt-9">
        <RotateCw aria-hidden="true" />
        {t("common.retry")}
      </Button>
    </div>
  );
}
