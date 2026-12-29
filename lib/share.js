import { whatsappNumber } from "@/lib/phone";
import { SITE_URL } from "@/lib/site";

/**
 * Lien qui ouvre WhatsApp avec un message prêt, au choix du contact. Pour
 * écrire à Invyra, voir whatsappLink (lib/site.js).
 *
 * @param {string} [number]  numéro international sans « + » (voir whatsappNumber)
 */
export function whatsappShareUrl(text, number = "") {
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/**
 * Conversation WhatsApp avec un invité, son invitation prête à partir. Un
 * simple lien : le navigateur ne le prend pas pour une fenêtre surgissante.
 */
export function guestWhatsappUrl(guest, eventTitle) {
  return whatsappShareUrl(
    [
      `Bonjour ${guest.name},`,
      `Voici votre invitation : *${eventTitle}*.`,
      `Ouvrez-la et donnez votre réponse ici :\n${SITE_URL}/invite/${guest.invitationToken}`,
    ].join("\n\n"),
    whatsappNumber(guest.phone),
  );
}
