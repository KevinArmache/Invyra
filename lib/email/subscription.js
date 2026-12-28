import "server-only";

import { contactRecipientId, verifyUnsubscribeToken } from "@/lib/email/unsubscribe";
import { prisma } from "@/lib/prisma";

/**
 * Abonnement aux annonces désigné par un jeton de désabonnement (voir
 * lib/email/unsubscribe.js), pour la page /unsubscribe et le désabonnement en
 * un clic des messageries.
 *
 * Un compte garde son choix dans User.marketingEmails, une adresse de contact
 * invité dans EmailOptout. Se désabonner par un lien écrit les deux : le choix
 * vaut pour toute l'adresse, et tient si le compte est supprimé alors que la
 * personne figure aussi parmi les contacts.
 */

const sameEmail = (email) => ({ email: { equals: email, mode: "insensitive" } });

/** Le compte d'un jeton de compte, ou le destinataire d'un jeton de contact. */
function findOwner(subject) {
  const recipientId = contactRecipientId(subject);
  return recipientId
    ? prisma.emailCampaignRecipient.findUnique({
        where: { id: recipientId },
        select: { email: true },
      })
    : prisma.user.findUnique({
        where: { id: subject },
        select: { email: true, marketingEmails: true },
      });
}

/**
 * @returns {Promise<null | { email: string, subscribed: boolean, hasAccount: boolean }>}
 *   null pour un jeton invalide, ou un compte supprimé
 */
export async function findSubscription(token) {
  const subject = verifyUnsubscribeToken(token);
  const owner = subject && (await findOwner(subject));
  if (!owner) return null;

  const { email } = owner;
  if (!contactRecipientId(subject)) {
    return { email, subscribed: owner.marketingEmails, hasAccount: true };
  }

  const [optout, user] = await Promise.all([
    prisma.emailOptout.findUnique({ where: { email } }),
    prisma.user.findFirst({ where: sameEmail(email), select: { marketingEmails: true } }),
  ]);
  return {
    email,
    subscribed: !optout && user?.marketingEmails !== false,
    hasAccount: Boolean(user),
  };
}

/** @returns {Promise<boolean>} faux pour un jeton invalide */
export async function setSubscription(token, subscribed) {
  const subject = verifyUnsubscribeToken(token);
  if (!subject) return false;

  const owner = await findOwner(subject);
  // Compte supprimé depuis : il ne reçoit déjà plus rien.
  if (!owner) return !contactRecipientId(subject);

  // Les contacts sont enregistrés en minuscules (lib/guests/contacts.js).
  const email = owner.email.toLowerCase();
  await prisma.$transaction([
    subscribed
      ? prisma.emailOptout.deleteMany({ where: { email } })
      : prisma.emailOptout.createMany({ data: [{ email }], skipDuplicates: true }),
    prisma.user.updateMany({ where: sameEmail(email), data: { marketingEmails: subscribed } }),
  ]);
  return true;
}
