import "server-only";

import { customAlphabet, nanoid } from "nanoid";

import { auth } from "@/lib/auth/server";
import { isActiveMember } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/site";

/**
 * Accès des membres de l'équipe. Personne ne s'inscrit : l'administrateur
 * crée le compte (app/actions/admin.js), puis le transmet de l'une de ces
 * deux façons :
 *
 *   « password »  un mot de passe généré, montré une seule fois ;
 *   « link »      un lien d'activation (/activate/<jeton>) à usage unique,
 *                 par lequel la personne choisit son mot de passe.
 *
 * Le lien s'appuie sur la réinitialisation de mot de passe de better-auth :
 * même jeton, même table `verifications`, où il est enregistré haché (voir
 * verification.storeIdentifier dans lib/auth/server.js).
 *
 * Aucune vérification de droits ici : elle se fait dans les server actions.
 */

export const ACCESS_METHODS = ["link", "password"];

/** Durée de vie d'un lien d'activation. */
export const ACTIVATION_DAYS = 7;

/** Longueurs acceptées par better-auth (voir emailAndPassword). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

/** Sans caractères ambigus (0/O, 1/l/I) : le mot de passe peut être recopié. */
const passwordBlock = customAlphabet(
  "23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ",
  4,
);

/** Mot de passe de 12 caractères, en trois groupes lisibles : « aB3d-…-… ». */
function newPassword() {
  return [passwordBlock(), passwordBlock(), passwordBlock()].join("-");
}

const resetIdentifier = (token) => `reset-password:${token}`;

const LOGIN_URL = `${SITE_URL}/login`;

export function activationUrl(token) {
  return `${SITE_URL}/activate/${token}`;
}

/** Annule le lien d'activation en attente d'un compte, s'il y en a un. */
export function cancelActivation(userId, db = prisma) {
  return db.verification.deleteMany({ where: { value: userId } });
}

/**
 * Ferme tout ce qui est ouvert pour un compte : sessions en cours et lien
 * d'activation en attente.
 */
export async function revokeAccess(userId, db = prisma) {
  await db.session.deleteMany({ where: { userId } });
  await cancelActivation(userId, db);
}

/** Remplace le mot de passe d'un compte par un nouveau, généré. */
async function grantPassword(userId) {
  const password = newPassword();
  const context = await auth.$context;
  const hash = await context.password.hash(password);

  await prisma.$transaction(async (tx) => {
    await tx.account.upsert({
      where: {
        providerId_accountId: { providerId: "credential", accountId: userId },
      },
      create: { userId, accountId: userId, providerId: "credential", password: hash },
      update: { password: hash },
    });
    // L'ancien mot de passe ne sert plus, ni dans une session déjà ouverte.
    await tx.user.update({ where: { id: userId }, data: { legacyPassword: null } });
    await revokeAccess(userId, tx);
  });
  return { password, loginUrl: LOGIN_URL };
}

/** Crée le lien d'activation d'un compte ; le précédent cesse de fonctionner. */
async function grantLink(userId) {
  const token = nanoid(32);
  const { internalAdapter } = await auth.$context;

  await cancelActivation(userId);
  await internalAdapter.createVerificationValue({
    identifier: resetIdentifier(token),
    value: userId,
    expiresAt: new Date(Date.now() + ACTIVATION_DAYS * 86_400_000),
  });
  return { token, url: activationUrl(token) };
}

/**
 * Donne à un compte de quoi se connecter.
 *
 * @param {string} userId
 * @param {"link"|"password"} method
 * @returns {Promise<{ password: string, loginUrl: string } | { token: string, url: string }>}
 */
export function grantAccess(userId, method) {
  return method === "password" ? grantPassword(userId) : grantLink(userId);
}

/**
 * Compte d'un lien d'activation, ou null si le lien est inconnu, déjà
 * utilisé, remplacé ou expiré, ou si le compte est suspendu.
 *
 * Lire le lien ne le consomme pas : WhatsApp l'ouvre pour construire son
 * aperçu avant même que la personne ne le touche.
 */
export async function findActivation(token) {
  if (typeof token !== "string" || !/^[\w-]{20,64}$/.test(token)) return null;

  const { internalAdapter } = await auth.$context;
  const verification = await internalAdapter.findVerificationValue(resetIdentifier(token));
  if (!verification || verification.expiresAt < new Date()) return null;

  const user = await prisma.user.findUnique({
    where: { id: verification.value },
    select: { id: true, name: true, email: true, role: true, suspended: true },
  });
  return isActiveMember(user) ? user : null;
}

/** Vrai si `password` est bien le mot de passe du compte, suspendu ou non. */
export async function passwordMatches(userId, password) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      legacyPassword: true,
      accounts: {
        where: { providerId: "credential" },
        select: { password: true },
        take: 1,
      },
    },
  });
  // Même ordre que migrateLegacyPassword (lib/auth/server.js) : le hash
  // hérité ne sert que si le compte n'a pas encore été migré.
  const hash = user?.accounts[0]?.password ?? user?.legacyPassword;
  if (!hash) return false;
  const context = await auth.$context;
  return context.password.verify({ hash, password });
}
