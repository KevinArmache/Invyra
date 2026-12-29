"use server";

import { canAccessEvent } from "@/app/actions/auth";
import {
  EVENT_FOR_EMAIL,
  appUrl,
  deliverInvitationEmail,
  emailFor,
} from "@/lib/email/guest-invitation";
import { blockingMailError, withMailSession } from "@/lib/email/transport";
import { prisma } from "@/lib/prisma";
import { Refusal, refusable } from "@/lib/refusal";

/** Invitations envoyées par appel (voir sendPendingInvitations). */
const SEND_BATCH = 20;

/** Pause entre deux e-mails, pour ne pas dépasser le débit du serveur SMTP. */
const SEND_PAUSE = 300;

/**
 * Envoyer une invitation demande le droit « guest.send ». Ces fonctions sont
 * des server actions, appelables depuis le navigateur : sans ce contrôle,
 * n'importe qui pourrait envoyer des e-mails.
 */
async function assertCanSend(eventId) {
  if (!(await canAccessEvent(eventId, "guest.send"))) throw new Error("Accès refusé");
}

/** Envoie l'invitation d'un invité par e-mail. */
export async function sendInvitationEmail(guestId) {
  return refusable(async () => {
    const guest = await prisma.guest.findUnique({
      where: { id: guestId },
      select: { eventId: true, email: true },
    });
    if (!guest) throw new Refusal("guest_gone");
    await assertCanSend(guest.eventId);
    if (!guest.email) throw new Refusal("guest_no_email");

    try {
      return await deliverInvitationEmail(guestId);
    } catch (error) {
      // La cause est déjà dans les journaux (voir deliverInvitationEmail).
      if (blockingMailError(error.cause)) throw new Refusal("mail_unavailable");
      throw new Refusal("mail_failed", { email: guest.email });
    }
  });
}

/**
 * Envoie l'invitation aux invités qui ne l'ont pas encore reçue par e-mail,
 * par petits lots : l'écran rappelle l'action tant qu'il en reste et montre
 * l'avancée. Une longue liste ne dépend donc pas de la durée d'un seul appel.
 *
 * Si le serveur SMTP refuse tout envoi, la série s'arrête (`blocked`) : les
 * invités qui restent ne sont pas en échec, ils attendent le prochain envoi.
 *
 * @param {string[]} [skip]  invités dont l'envoi vient d'échouer : ils restent
 *   à envoyer, mais pas dans cette série
 * @returns {Promise<{ sent: number, failed: string[], remaining: number, blocked: boolean }>}
 */
export async function sendPendingInvitations(eventId, skip = []) {
  await assertCanSend(eventId);

  const event = await prisma.event.findFirst({ where: { id: eventId }, ...EVENT_FOR_EMAIL });
  if (!event) throw new Error("Événement introuvable");

  const pending = {
    eventId,
    // Un invité inscrit par le lien unique peut ne pas avoir d'e-mail :
    // `not: ""` écarte aussi les NULL (en SQL, NULL <> '' n'est pas vrai).
    email: { not: "" },
    emailSentAt: null,
    id: { notIn: Array.isArray(skip) ? skip.map(String).slice(0, 5000) : [] },
  };
  const guests = await prisma.guest.findMany({
    where: pending,
    orderBy: { createdAt: "asc" },
    take: SEND_BATCH,
  });

  let sent = 0;
  const failed = [];
  let blocked = false;
  await withMailSession(async (send) => {
    for (const guest of guests) {
      const { subject, text, html } = emailFor(guest, event, appUrl());
      try {
        await send({ to: guest.email, subject, text, html });
        await prisma.guest.update({
          where: { id: guest.id },
          data: { emailSentAt: new Date(), invitationSentAt: new Date() },
        });
        sent += 1;
      } catch (error) {
        blocked = blockingMailError(error) !== null;
        if (blocked) {
          console.error("[Email] Envoi des invitations arrêté :", error.message);
          break;
        }
        console.error(`[Email] Échec de l'envoi à ${guest.email} :`, error.message);
        failed.push(guest.id);
      }
      await new Promise((resolve) => setTimeout(resolve, SEND_PAUSE));
    }
  });

  const remaining = (await prisma.guest.count({ where: pending })) - failed.length;
  return { sent, failed, remaining: Math.max(0, remaining), blocked };
}

/** Note l'envoi par WhatsApp (le lien se compose à l'écran, voir lib/share.js). */
export async function markWhatsAppSent(guestId) {
  const guest = await prisma.guest.findUnique({
    where: { id: guestId },
    select: { eventId: true },
  });
  if (!guest) throw new Error("Invité introuvable");
  await assertCanSend(guest.eventId);

  await prisma.guest.update({
    where: { id: guestId },
    data: { whatsappSentAt: new Date(), invitationSentAt: new Date() },
  });
}
