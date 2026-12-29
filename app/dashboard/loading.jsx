import { getTranslations } from "@/lib/i18n/server";

/**
 * Pendant que la page va chercher ses données : son titre, sa barre et ses
 * lignes en attente, plutôt qu'un rond qui tourne. Rien ne se déplace à
 * l'arrivée des données.
 */
export default async function DashboardLoading() {
  const { t } = await getTranslations();

  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">{t("common.loading")}</span>

      <div className="skeleton h-12 w-72 max-w-full" />
      <div className="skeleton mt-4 h-4 w-96 max-w-full" />

      <div className="surface mt-10 divide-y divide-ink-700">
        {[0, 1, 2, 3, 4].map((line) => (
          <div key={line} className="flex items-center gap-5 px-5 py-5 sm:px-6">
            <div className="skeleton h-9 w-12 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="skeleton h-4 w-56 max-w-full" />
              <div className="skeleton mt-2.5 h-3 w-36" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
