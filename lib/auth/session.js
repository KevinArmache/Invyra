import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";

import { permissionsFor } from "@/lib/auth/permissions";
import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";

/**
 * Rôles de l'équipe : l'administrateur et, en dessous de lui, les éditeurs.
 * Un éditeur voit tous les événements ; ce qu'il peut y faire, et le reste,
 * se règle dans Admin › Permissions (voir lib/auth/permissions.js).
 *
 * Toute autre valeur (« user », celle que la base donne par défaut) n'ouvre
 * rien : un compte créé par erreur reste sans accès.
 */
export const TEAM_ROLES = ["admin", "editor"];

/** @param {{ role?: string, suspended?: boolean } | null} user */
export function isActiveMember(user) {
  return Boolean(user && !user.suspended && TEAM_ROLES.includes(user.role));
}

/**
 * Compte connecté, ou null s'il n'y en a pas, s'il est suspendu ou s'il n'a
 * pas de rôle dans l'équipe.
 *
 * better-auth garde une copie de la session dans un cookie pendant quelques
 * minutes (voir session.cookieCache) : une suspension, un changement de rôle
 * ou une session fermée par un nouveau mot de passe n'y apparaît pas tout de
 * suite. La session est donc relue en base avec son compte, une seule fois
 * par rendu grâce à cache().
 *
 * Le cookie est lu par cookies() et non par headers() : après une action qui
 * ouvre une nouvelle session (changer son mot de passe), Next redessine la
 * page avec le nouveau cookie dans le premier, l'ancien dans le second, et la
 * personne se retrouvait déconnectée.
 */
export const getActiveUser = cache(async () => {
  const current = await auth.api.getSession({
    headers: new Headers({ cookie: (await cookies()).toString() }),
  });
  if (!current) return null;

  const session = await prisma.session.findUnique({
    where: { id: current.session.id },
    select: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          company: true,
          phone: true,
          role: true,
          suspended: true,
          marketingEmails: true,
          createdAt: true,
        },
      },
    },
  });
  return isActiveMember(session?.user) ? session.user : null;
});

/** Droits d'un rôle : ceux d'origine, puis les réglages de l'administrateur. */
export async function getRolePermissions(role) {
  const changes = await prisma.rolePermission.findMany({
    where: { role },
    select: { permission: true, allowed: true },
  });
  return permissionsFor(role, changes);
}

/**
 * Droits de la personne connectée, sous la forme { "event.edit": true, … }.
 * Relus en base à chaque requête : un droit retiré ne sert plus dès l'action
 * suivante.
 */
export const getPermissions = cache(async () => {
  const user = await getActiveUser();
  // Seuls les droits des éditeurs se règlent.
  return user?.role === "editor" ? getRolePermissions("editor") : permissionsFor(user?.role);
});
