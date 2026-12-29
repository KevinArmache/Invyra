/**
 * Classes des onglets, dans un module à part : un composant serveur ne peut
 * pas lire une constante d'un module « use client », il n'en reçoit qu'une
 * référence.
 */

/**
 * Onglets posés sur un filet : celui qui est ouvert est éclairé par dessous.
 * Sur téléphone, la rangée défile au lieu de se tasser.
 */
export const tabsListClasses =
  "no-scrollbar flex w-full items-end gap-6 overflow-x-auto border-b border-ink-700";

export const tabClasses =
  "relative inline-flex shrink-0 cursor-pointer items-center gap-2 pt-1 pb-3 text-sm font-medium whitespace-nowrap text-ink-400 transition-colors duration-150 outline-none after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:origin-left after:scale-x-0 after:bg-flame after:transition-transform after:duration-300 after:ease-(--ease-out) hover:text-ink-50 focus-visible:text-flame disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-ink-50 data-[state=active]:after:scale-x-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";
