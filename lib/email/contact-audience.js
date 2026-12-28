import "server-only";

import { Prisma } from "@/prisma/generated/prisma/client";
import { DELETED_PREFIX, EVENT_PREFIX, TECHNICAL_EMAIL_DOMAIN } from "@/lib/email/campaign";
import { prisma } from "@/lib/prisma";

/**
 * Destinataires d'un e-mail aux contacts invités (audience "contacts", voir
 * app/actions/campaign.js), choisis selon leur origine : l'événement où nous
 * les avons obtenus, et comment (lien unique, ou ajout par l'hôte).
 *
 * Une adresse ne reçoit l'e-mail qu'une fois, même avec plusieurs fiches.
 * Elle est écartée si la personne s'est désabonnée (email_optouts), ou si un
 * compte Invyra de même adresse refuse les nouveautés ou est suspendu.
 */

/** Condition SQL d'une adresse à qui l'on peut écrire (`c` : contacts). */
const REACHABLE = Prisma.sql`
  c."email" LIKE '%_@_%'
  AND c."email" NOT LIKE ${`%${TECHNICAL_EMAIL_DOMAIN}`}
  AND NOT EXISTS (SELECT 1 FROM "email_optouts" o WHERE o."email" = c."email")
  AND NOT EXISTS (
    SELECT 1 FROM "users" u
    WHERE lower(u."email") = c."email" AND (u."suspended" OR NOT u."marketingEmails")
  )`;

/** @param {{ source: string | null, origins: string[] }} filter  voir normalizeContactFilter */
function filterSql({ source, origins }) {
  const conditions = [REACHABLE];
  if (source) conditions.push(Prisma.sql`c."source" = ${source}`);
  if (origins.length > 0) {
    const pick = (prefix) =>
      origins.filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
    conditions.push(Prisma.sql`(
      c."eventId" = ANY(${pick(EVENT_PREFIX)}::text[])
      OR (c."eventId" IS NULL AND c."eventTitle" = ANY(${pick(DELETED_PREFIX)}::text[]))
    )`);
  }
  return Prisma.join(conditions, " AND ");
}

/** Nombre d'adresses distinctes qui recevraient l'e-mail. */
export async function countContactRecipients(filter) {
  const [row] = await prisma.$queryRaw`
    SELECT count(DISTINCT c."email")::int AS "count" FROM "contacts" c WHERE ${filterSql(filter)}`;
  return row.count;
}

/**
 * Les destinataires, un par adresse, avec le dernier nom connu.
 *
 * @returns {Promise<Array<{ email: string, name: string }>>}
 */
export function findContactRecipients(filter) {
  return prisma.$queryRaw`
    SELECT DISTINCT ON (c."email") c."email", c."name"
    FROM "contacts" c
    WHERE ${filterSql(filter)}
    ORDER BY c."email", c."updatedAt" DESC`;
}

/**
 * Parmi ces adresses, celles à qui l'on peut encore écrire au moment de
 * l'envoi, avec l'événement d'où vient le contact (cité en bas de l'e-mail).
 * Une adresse désabonnée ou effacée du répertoire depuis le lancement est
 * absente du résultat.
 *
 * @returns {Promise<Map<string, { eventTitle: string }>>}
 */
export async function findReachableContacts(emails) {
  if (emails.length === 0) return new Map();
  const rows = await prisma.$queryRaw`
    SELECT DISTINCT ON (c."email") c."email", coalesce(e."title", c."eventTitle") AS "eventTitle"
    FROM "contacts" c
    LEFT JOIN "events" e ON e."id" = c."eventId"
    WHERE c."email" = ANY(${emails}::text[]) AND ${REACHABLE}
    ORDER BY c."email", c."createdAt"`;
  return new Map(rows.map(({ email, eventTitle }) => [email, { eventTitle }]));
}

/**
 * Les événements d'où viennent les contacts joignables, du plus récent au
 * plus ancien, pour les choisir dans le formulaire. `counts` : adresses en
 * tout, et selon la façon dont elles ont été obtenues.
 *
 * @returns {Promise<Array<{ key: string, title: string, eventDate: Date | null, deleted: boolean, counts: { all: number, link: number, host: number } }>>}
 */
export async function getContactOrigins() {
  const rows = await prisma.$queryRaw`
    SELECT
      c."eventId",
      coalesce(e."title", c."eventTitle") AS "title",
      max(coalesce(e."eventDate", c."eventDate")) AS "eventDate",
      count(DISTINCT c."email")::int AS "all",
      (count(DISTINCT c."email") FILTER (WHERE c."source" = 'link'))::int AS "link",
      (count(DISTINCT c."email") FILTER (WHERE c."source" = 'host'))::int AS "host"
    FROM "contacts" c
    LEFT JOIN "events" e ON e."id" = c."eventId"
    WHERE ${REACHABLE}
    GROUP BY 1, 2
    ORDER BY max(c."createdAt") DESC`;
  return rows.map(({ eventId, title, eventDate, all, link, host }) => ({
    key: eventId ? `${EVENT_PREFIX}${eventId}` : `${DELETED_PREFIX}${title}`,
    title,
    eventDate,
    deleted: !eventId,
    counts: { all, link, host },
  }));
}
