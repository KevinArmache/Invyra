import "server-only";

import { normalizePhone, phoneKey } from "@/lib/phone";

/**
 * Répertoire des contacts (table `contacts`) : l'e-mail et le téléphone de
 * chaque invité, ajouté par l'hôte ou inscrit par le lien unique, avec
 * l'événement où nous l'avons obtenu.
 *
 * Une fiche survit à la suppression de l'invité, de l'événement et du compte
 * de l'hôte. Elle se consulte et se supprime depuis Admin › Contacts. Un admin
 * peut écrire à ces contacts depuis Admin › E-mails (voir
 * lib/email/contact-audience.js).
 */

const PHONE_MAX = 30;

/** Un même numéro écrit de deux façons : on garde celui qui a son indicatif. */
function preferInternational(current, other) {
  return !current.startsWith("+") && other.startsWith("+") ? other : current;
}

/**
 * Enregistre les coordonnées d'un invité. À appeler dans la transaction qui
 * écrit l'invité : l'un n'est pas enregistré sans l'autre.
 *
 * Aucune coordonnée n'est jamais écrasée :
 *   · même e-mail et même numéro : la fiche est mise à jour ;
 *   · fiche qui n'a que l'un des deux : elle est complétée, et deux fiches
 *     partielles qui se rejoignent n'en font plus qu'une ;
 *   · même e-mail avec un autre numéro (ou l'inverse) : nouvelle fiche.
 *
 * L'événement et l'origine restent ceux du premier enregistrement ; le nom
 * est le dernier connu.
 *
 * @param {object} tx  transaction Prisma en cours
 * @param {object} contact
 * @param {string} contact.name
 * @param {string | null} [contact.email]
 * @param {string | null} [contact.phone]
 * @param {string} contact.source  "host" ou "link" (Guest.source)
 * @param {{ id: string, title: string, eventDate: Date | null }} contact.event
 */
export async function recordContact(tx, { name, email, phone, source, event }) {
  const mail = String(email ?? "").trim().toLowerCase();
  const key = phoneKey(phone);
  if (!mail && !key) return;

  // Un numéro que normalizePhone refuse (trop court…) est gardé tel quel.
  const number = key
    ? (normalizePhone(phone) ?? String(phone).trim().slice(0, PHONE_MAX))
    : "";

  // Les écritures du répertoire passent l'une après l'autre : deux
  // inscriptions simultanées ne créent pas deux fiches. Libéré en fin de
  // transaction. $executeRaw : la fonction ne renvoie rien à lire.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('contacts'))`;

  let where = mail ? { email: mail } : { phoneKey: key };
  if (mail && key) {
    where = {
      OR: [
        { email: mail, phoneKey: key },
        { email: mail, phoneKey: "" },
        { email: "", phoneKey: key },
      ],
    };
  }
  const known = await tx.contact.findMany({ where, orderBy: { createdAt: "asc" } });

  if (known.length === 0) {
    await tx.contact.create({
      data: {
        name,
        email: mail,
        phone: number,
        phoneKey: key,
        source,
        eventId: event.id,
        eventTitle: event.title,
        eventDate: event.eventDate,
      },
    });
    return;
  }

  // Une seule coordonnée, déjà connue : rien à compléter, seule la fiche la
  // plus récente est rafraîchie.
  if (!mail || !key) {
    const latest = known.reduce((a, b) => (b.updatedAt > a.updatedAt ? b : a));
    await tx.contact.update({
      where: { id: latest.id },
      data: { name, ...(key && { phone: preferInternational(number, latest.phone) }) },
    });
    return;
  }

  // La plus ancienne fiche porte l'événement d'origine : c'est elle qui
  // reste. Les autres s'y fondent, retirées d'abord pour libérer l'unicité.
  const [oldest, ...others] = known;
  if (others.length > 0) {
    await tx.contact.deleteMany({
      where: { id: { in: others.map((contact) => contact.id) } },
    });
  }
  await tx.contact.update({
    where: { id: oldest.id },
    data: {
      name,
      email: mail,
      phone: known.map((contact) => contact.phone).reduce(preferInternational, number),
      phoneKey: key,
    },
  });
}

// ─── Consultation (Admin › Contacts) ────────────────────────────────────────

/** Colonnes lues par la page et par l'export (voir contactView). */
export const CONTACT_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  source: true,
  eventId: true,
  eventTitle: true,
  eventDate: true,
  createdAt: true,
  event: { select: { title: true, eventDate: true } },
};

/**
 * Fiche affichée. Tant que l'événement existe, son titre et sa date actuels ;
 * ensuite, ceux copiés dans la fiche.
 */
export function contactView({ event, ...contact }) {
  if (!event) return contact;
  return { ...contact, eventTitle: event.title, eventDate: event.eventDate };
}

/** Recherche saisie : espaces superflus retirés, longueur bornée. */
export function cleanContactQuery(query) {
  return typeof query === "string" ? query.replace(/\s+/g, " ").trim().slice(0, 100) : "";
}

/**
 * Filtre d'une recherche : nom, e-mail, événement ou numéro. Un numéro se
 * trouve quelle que soit son écriture (« 0812 345 », « +243 812… »).
 */
export function contactsWhere(query) {
  const text = cleanContactQuery(query);
  if (!text) return {};

  const contains = { contains: text, mode: "insensitive" };
  const or = [
    { name: contains },
    { email: contains },
    { eventTitle: contains },
    { event: { title: contains } },
  ];
  // Seulement si la recherche ressemble à un numéro : « Gala 2026 » ne doit
  // pas remonter les numéros qui contiennent 2026.
  const digits = text.replace(/\D/g, "");
  if (digits.length >= 3 && /^[\d\s+().-]+$/.test(text)) {
    or.push({ phone: { contains: digits } });
    const local = phoneKey(digits).replace(/^0+/, "");
    if (local) or.push({ phoneKey: { contains: local } });
  }
  return { OR: or };
}
