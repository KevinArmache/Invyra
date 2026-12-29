"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  findActivation,
  passwordMatches,
} from "@/lib/auth/access";
import { auth } from "@/lib/auth/server";
import { getActiveUser, getPermissions, isActiveMember } from "@/lib/auth/session";
import { Refusal, refusable } from "@/lib/refusal";

/**
 * Session de la personne connectée, sous la forme qu'attend le reste du code :
 * `{ userId, email, name, role, permissions }`, avec `role` « admin » ou
 * « editor », et `permissions` ses droits (voir lib/auth/permissions.js) :
 * `session.permissions["event.delete"]`.
 *
 * Null pour un compte suspendu ou sans rôle, même si son cookie est encore
 * valide : il est traité comme déconnecté (voir getActiveUser).
 */
export async function getSession() {
  const user = await getActiveUser();
  if (!user) return null;
  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    permissions: await getPermissions(),
  };
}

// ─── Auth ────────────────────────────────────────────────────────────────────

/**
 * Connexion. Les refus reviennent sous forme de code (`{ error }`), traduits
 * par le formulaire : en production, le message d'une exception n'atteint pas
 * le navigateur.
 *   "invalid"    email inconnu ou mot de passe faux, sans dire lequel
 *   "suspended"  compte suspendu, ou sans rôle dans l'équipe
 */
export async function login(email, password) {
  const normalized = String(email ?? "").trim().toLowerCase();
  if (!normalized || typeof password !== "string" || !password) {
    return { error: "invalid" };
  }

  const existing = await prisma.user.findUnique({
    where: { email: normalized },
    select: { id: true, role: true, suspended: true },
  });
  if (existing && !isActiveMember(existing)) {
    // Le motif n'est donné qu'à qui connaît le mot de passe : sinon,
    // n'importe qui saurait si une adresse a un compte.
    return {
      error: (await passwordMatches(existing.id, password)) ? "suspended" : "invalid",
    };
  }

  try {
    await auth.api.signInEmail({
      body: { email: normalized, password },
      headers: await headers(),
    });
  } catch (error) {
    // Une panne n'est pas un mauvais mot de passe : elle remonte à l'écran.
    if (!(error?.statusCode < 500)) throw error;
    return { error: "invalid" };
  }
  return { success: true };
}

function isPasswordLongEnough(password) {
  return (
    typeof password === "string" &&
    password.length >= PASSWORD_MIN &&
    password.length <= PASSWORD_MAX
  );
}

/**
 * Choix du mot de passe depuis un lien d'activation (/activate/<jeton>, voir
 * lib/auth/access.js), puis connexion. Le lien ne sert qu'une fois.
 *
 * @returns {Promise<{ error: string } | { success: true, signedIn: boolean }>}
 *   refus : voir `errors.password_length` et `errors.account_link_expired`
 */
export async function activateAccess(token, password) {
  if (!isPasswordLongEnough(password)) return { error: "password_length" };

  const user = await findActivation(token);
  if (!user) return { error: "account_link_expired" };

  try {
    await auth.api.resetPassword({ body: { token, newPassword: password } });
  } catch (error) {
    // Lien utilisé entre-temps, dans un autre onglet par exemple.
    if (error?.body?.code === "INVALID_TOKEN") return { error: "account_link_expired" };
    console.error("[activate] Mot de passe non enregistré :", error);
    return { error: "unknown" };
  }

  // Le hash hérité ne doit plus servir de porte dérobée.
  await prisma.user.update({
    where: { id: user.id },
    data: { legacyPassword: null },
  });

  // Le mot de passe est déjà enregistré : si la connexion échoue, la personne
  // se connecte elle-même.
  const result = await login(user.email, password).catch(() => ({}));
  return { success: true, signedIn: Boolean(result.success) };
}

export async function logout() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}

/** Profil complet de la personne connectée, ou null (mêmes règles que getSession). */
export async function getCurrentUser() {
  return getActiveUser();
}

// ─── Garde-fous ──────────────────────────────────────────────────────────────

export async function requireAuth() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/dashboard");
  return session;
}

/**
 * Page ou action qui demande un droit précis ; sans lui, retour au tableau de
 * bord. L'administrateur a toujours tous les droits.
 *
 * @param {string} permission  voir lib/auth/permissions.js
 */
export async function requirePermission(permission) {
  const session = await requireAuth();
  if (!session.permissions[permission]) redirect("/dashboard");
  return session;
}

/**
 * Droit d'ouvrir un événement : toute l'équipe, sur tous les événements de la
 * plateforme. Avec `permission`, droit d'y faire une chose précise.
 *
 * C'est la seule règle d'accès aux événements. Pour la restreindre un jour (à
 * la personne qui a créé l'événement, par exemple), c'est ici.
 *
 * @param {string} eventId
 * @param {string} [permission]  « event.delete », « guest.send »… ; absent
 *   pour une simple lecture
 */
export async function canAccessEvent(eventId, permission) {
  const session = await getSession();
  if (!session || typeof eventId !== "string") return false;
  return permission === undefined || Boolean(session.permissions[permission]);
}

// ─── Profil ──────────────────────────────────────────────────────────────────

/** Texte d'un champ du profil, ou null s'il est vide. */
function profileText(value, max) {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max) || null;
}

/** @param {{ name: string, company?: string, phone?: string }} data */
export async function updateProfile(data) {
  return refusable(async () => {
    const session = await getSession();
    if (!session) throw new Error("Non authentifié");

    const name = profileText(data?.name, 120);
    if (!name) throw new Refusal("account_name");
    await prisma.user.update({
      where: { id: session.userId },
      data: {
        name,
        company: profileText(data.company, 120),
        phone: profileText(data.phone, 30),
      },
    });
  });
}

/** Recevoir ou non les e-mails d'annonce (nouveaux modèles, nouveautés). */
export async function updateMyEmailPreferences(marketingEmails) {
  const session = await getSession();
  if (!session) throw new Error("Non authentifié");

  await prisma.user.update({
    where: { id: session.userId },
    data: { marketingEmails: Boolean(marketingEmails) },
  });
}

/** Change le mot de passe et ferme les autres sessions. */
export async function changePassword(currentPassword, newPassword) {
  return refusable(async () => {
    const session = await getSession();
    if (!session) throw new Error("Non authentifié");

    if (!isPasswordLongEnough(newPassword)) throw new Refusal("password_length");

    try {
      await auth.api.changePassword({
        body: { currentPassword, newPassword, revokeOtherSessions: true },
        headers: await headers(),
      });
    } catch (error) {
      if (error?.body?.code === "INVALID_PASSWORD") throw new Refusal("password_wrong");
      throw error;
    }

    // Le hash hérité ne doit plus servir de porte dérobée.
    await prisma.user.update({
      where: { id: session.userId },
      data: { legacyPassword: null },
    });
    return { success: true };
  });
}
