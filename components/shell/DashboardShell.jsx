"use client";

import MobileNav from "@/components/shell/MobileNav";
import Sidebar from "@/components/shell/Sidebar";
import { navigationFor } from "@/components/shell/navigation";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Cadre de l'espace connecté : un panneau à gauche sur grand écran, une barre
 * sous le pouce sur téléphone et tablette. Les pages qu'il enveloppe restent
 * des Server Components et vont chercher leurs données elles-mêmes.
 *
 * Le repli du panneau est porté à ce niveau, parce que la marge du contenu
 * doit le suivre.
 *
 * @param {Record<string, boolean>} props.permissions  droits de la personne :
 *   le menu n'affiche que les pages qu'elle peut ouvrir
 */
export default function DashboardShell({ user, permissions, logoutAction, children }) {
  const { t } = useTranslation();
  const [isCollapsed, toggleCollapse] = useSidebarCollapsed();
  const navigation = navigationFor(permissions);
  const canCreate = permissions["event.create"];

  return (
    <>
      {/* Déconnexion par server action : les boutons des menus soumettent ce
          formulaire, ce qui évite d'embarquer un gestionnaire client. */}
      <form id="logout-form" action={logoutAction} className="hidden" />

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:bg-flame focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-900"
      >
        {t("common.skip")}
      </a>

      <Sidebar
        user={user}
        navigation={navigation}
        canCreate={canCreate}
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleCollapse}
      />
      <MobileNav user={user} navigation={navigation} canCreate={canCreate} />

      <main
        id="main"
        className={`min-h-[100dvh] px-4 pt-6 pb-[calc(6.5rem+env(safe-area-inset-bottom))] transition-[padding] duration-200 sm:px-8 lg:pt-12 lg:pb-16 ${
          isCollapsed ? "lg:pr-12 lg:pl-[calc(76px+3rem)]" : "lg:pr-12 lg:pl-[calc(15.5rem+3rem)]"
        }`}
      >
        <div className="mx-auto w-full max-w-[84rem]">{children}</div>
      </main>
    </>
  );
}
