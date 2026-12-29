import Link from "next/link";

import { tabClasses, tabsListClasses } from "@/components/ui/tab-classes";

/**
 * Des onglets qui sont de vraies pages, ou des vues d'une page : chacun a son
 * adresse, se partage et survit au retour arrière.
 *
 * @param {string} props.label  nom de l'ensemble, pour les lecteurs d'écran
 * @param {Array<{ href: string, label: string, active: boolean }>} props.items
 */
export default function LinkTabs({ label, items, className = "" }) {
  return (
    <nav aria-label={label} className={`${tabsListClasses} ${className}`}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          data-state={item.active ? "active" : "inactive"}
          className={tabClasses}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
