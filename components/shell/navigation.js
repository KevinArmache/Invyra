import {
  CalendarDays,
  ContactRound,
  House,
  LayoutTemplate,
  Tag,
  UsersRound,
} from "lucide-react";

/**
 * Le menu de l'espace connecté, en un seul endroit. Il est lu par
 * DashboardShell, côté client : ses icônes sont des composants, donc des
 * fonctions, qu'un layout serveur ne peut pas passer en propriété.
 *
 * Une entrée regroupe une ou plusieurs pages, reliées par des onglets (voir
 * AreaTabs). Chaque page a son droit (`permission`, voir
 * lib/auth/permissions.js) : l'entrée mène à la première page permise, et
 * disparaît si aucune ne l'est. La page vérifie elle-même son droit.
 */
export const NAVIGATION = [
  {
    key: "main",
    items: [
      {
        key: "portal.sidebar.home",
        icon: House,
        pages: [{ href: "/dashboard", exact: true }],
      },
      {
        key: "portal.sidebar.events",
        icon: CalendarDays,
        pages: [{ href: "/dashboard/events" }],
      },
      {
        key: "portal.sidebar.templates",
        icon: LayoutTemplate,
        pages: [{ href: "/dashboard/templates" }],
      },
    ],
  },
  {
    key: "admin",
    label: "portal.sidebar.admin",
    items: [
      {
        key: "portal.sidebar.team",
        icon: UsersRound,
        pages: [
          {
            href: "/admin/users",
            label: "portal.admin.tabs.access",
            permission: "team.manage",
          },
          {
            href: "/admin/permissions",
            label: "portal.admin.tabs.permissions",
            permission: "team.manage",
          },
        ],
      },
      {
        key: "portal.sidebar.contacts",
        icon: ContactRound,
        pages: [
          {
            href: "/admin/contacts",
            label: "portal.admin.tabs.contacts",
            permission: "contact.manage",
          },
          {
            href: "/admin/emails",
            label: "portal.admin.tabs.emails",
            permission: "campaign.send",
          },
        ],
      },
      {
        key: "portal.sidebar.pricing",
        icon: Tag,
        pages: [{ href: "/admin/pricing", permission: "pricing.manage" }],
      },
    ],
  },
];

/** Une page est ouverte sur son adresse et sur celles qu'elle contient. */
export function isPageActive(pathname, { href, exact }) {
  return pathname === href || (!exact && pathname.startsWith(`${href}/`));
}

/**
 * Le menu d'une personne : les pages permises, les entrées et les groupes qui
 * en ont encore au moins une.
 *
 * @param {Record<string, boolean>} permissions
 */
export function navigationFor(permissions) {
  const isAllowed = ({ permission }) => !permission || permissions[permission];
  return NAVIGATION.map((group) => ({
    ...group,
    items: group.items
      .map((item) => ({ ...item, pages: item.pages.filter(isAllowed) }))
      .filter((item) => item.pages.length > 0),
  })).filter((group) => group.items.length > 0);
}
