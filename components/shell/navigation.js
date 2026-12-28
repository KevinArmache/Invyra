import {
  ArrowLeft,
  BarChart3,
  Calendar,
  ContactRound,
  LayoutDashboard,
  LayoutTemplate,
  ListChecks,
  Mail,
  Settings,
  Shield,
  Users,
} from "lucide-react";

/**
 * Menus de l'espace connecté. Ils sont lus par DashboardShell, côté client :
 * leurs icônes sont des composants, donc des fonctions, qu'un layout serveur
 * ne peut pas lui passer en propriété. Un layout choisit son menu par son nom
 * (`section`).
 *
 * `permission` : le droit qu'il faut pour voir l'entrée (voir
 * lib/auth/permissions.js). La page le vérifie elle-même.
 */

export const NAVIGATION = [
  {
    href: "/dashboard",
    icon: LayoutDashboard,
    key: "portal.sidebar.dashboard",
    exact: true,
  },
  { href: "/dashboard/events", icon: Calendar, key: "portal.sidebar.events" },
  {
    href: "/dashboard/templates",
    icon: LayoutTemplate,
    key: "portal.sidebar.templates",
  },
  {
    href: "/dashboard/analytics",
    icon: BarChart3,
    key: "portal.sidebar.analytics",
    permission: "stats.view",
  },
  {
    href: "/dashboard/settings",
    icon: Settings,
    key: "portal.sidebar.settings",
  },
];

/** Vers l'administration : `href` est la première page permise. */
export const ADMIN_LINK = {
  icon: Shield,
  key: "portal.sidebar.admin",
};

export const ADMIN_NAVIGATION = [
  {
    href: "/admin",
    icon: LayoutDashboard,
    key: "portal.admin.overview",
    exact: true,
    permission: "team.manage",
  },
  {
    href: "/admin/users",
    icon: Users,
    key: "portal.admin.users",
    permission: "team.manage",
  },
  {
    href: "/admin/permissions",
    icon: ListChecks,
    key: "portal.admin.permissions.title",
    permission: "team.manage",
  },
  {
    href: "/admin/events",
    icon: Calendar,
    key: "portal.admin.events",
    permission: "team.manage",
  },
  {
    href: "/admin/contacts",
    icon: ContactRound,
    key: "portal.admin.contacts",
    permission: "contact.manage",
  },
  {
    href: "/admin/emails",
    icon: Mail,
    key: "portal.admin.emails",
    permission: "campaign.send",
  },
];

/** Retour à l'espace principal, en pied du panneau d'administration. */
export const DASHBOARD_LINK = {
  href: "/dashboard",
  icon: ArrowLeft,
  key: "portal.sidebar.dashboard",
};
