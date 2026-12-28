-- ─────────────────────────────────────────────────────────────────────────────
-- Reprise : invités déjà en base copiés dans le répertoire des contacts
--
-- À lancer UNE FOIS, après le déploiement du code qui remplit `contacts`
-- (014-contacts.sql) : les invités ajoutés entre-temps sont ainsi repris eux
-- aussi. La relancer ne crée pas de doublon, mais recréerait les fiches qu'un
-- admin a supprimées et dont l'invité existe encore.
--
-- Mêmes règles que recordContact (lib/guests/contacts.js) :
--   · une fiche par couple e-mail + numéro, comparé sur ses 9 derniers
--     chiffres ;
--   · événement, origine et date : ceux du premier invité connu ;
--   · nom : le dernier connu ; numéro : de préférence avec son indicatif ;
--   · une fiche sans numéro (ou sans e-mail) disparaît quand une fiche
--     complète porte la même coordonnée, et lui laisse son événement
--     d'origine s'il est plus ancien.
--
-- Appliquée avec :  node --env-file=.env prisma/scripts/apply-sql.mjs prisma/migrations-sql/015-contacts-backfill.sql
-- ─────────────────────────────────────────────────────────────────────────────

-- Même verrou que recordContact : aucune inscription ne passe pendant la reprise.
SELECT pg_advisory_xact_lock(hashtext('contacts'));

WITH digits AS (
    SELECT
        g."name",
        g."source",
        g."eventId",
        e."title" AS "eventTitle",
        e."eventDate",
        g."createdAt",
        lower(regexp_replace(coalesce(g."email", ''), '^\s+|\s+$', '', 'g')) AS "email",
        regexp_replace(coalesce(g."phone", ''), '^\s+|\s+$', '', 'g') AS "raw",
        regexp_replace(coalesce(g."phone", ''), '\D', '', 'g') AS "digits"
    FROM "guests" g
    JOIN "events" e ON e."id" = g."eventId"
),
cleaned AS (
    -- Équivalent de normalizePhone et phoneKey (lib/phone.js).
    SELECT
        d.*,
        right(d."digits", 9) AS "phoneKey",
        CASE
            WHEN d."digits" = '' THEN ''
            WHEN d."raw" LIKE '+%' AND length(d."digits") BETWEEN 8 AND 15
                THEN '+' || d."digits"
            WHEN d."raw" NOT LIKE '+%' AND d."digits" LIKE '00%'
                AND length(d."digits") - 2 BETWEEN 8 AND 15
                THEN '+' || substr(d."digits", 3)
            WHEN d."raw" NOT LIKE '+%' AND d."digits" NOT LIKE '00%'
                AND length(d."digits") BETWEEN 8 AND 15
                THEN d."digits"
            ELSE left(d."raw", 30)
        END AS "phone"
    FROM digits d
),
grouped AS (
    SELECT
        "email",
        "phoneKey",
        (array_agg("name" ORDER BY "createdAt" DESC))[1] AS "name",
        (array_agg("phone" ORDER BY ("phone" LIKE '+%') DESC, "createdAt" DESC))[1] AS "phone",
        (array_agg("source" ORDER BY "createdAt"))[1] AS "source",
        (array_agg("eventId" ORDER BY "createdAt"))[1] AS "eventId",
        (array_agg("eventTitle" ORDER BY "createdAt"))[1] AS "eventTitle",
        (array_agg("eventDate" ORDER BY "createdAt"))[1] AS "eventDate",
        min("createdAt") AS "createdAt",
        max("createdAt") AS "updatedAt"
    FROM cleaned
    WHERE "email" <> '' OR "phoneKey" <> ''
    GROUP BY "email", "phoneKey"
)
INSERT INTO "contacts" (
    "id", "name", "email", "phone", "phoneKey", "source",
    "eventId", "eventTitle", "eventDate", "createdAt", "updatedAt"
)
SELECT
    gen_random_uuid()::text, "name", "email", "phone", "phoneKey", "source",
    "eventId", "eventTitle", "eventDate", "createdAt", "updatedAt"
FROM grouped
-- Fiche déjà écrite par le site : seule son origine est corrigée, si l'invité
-- repris est plus ancien.
ON CONFLICT ("email", "phoneKey") DO UPDATE SET
    "source" = EXCLUDED."source",
    "eventId" = EXCLUDED."eventId",
    "eventTitle" = EXCLUDED."eventTitle",
    "eventDate" = EXCLUDED."eventDate",
    "createdAt" = EXCLUDED."createdAt"
WHERE EXCLUDED."createdAt" < "contacts"."createdAt";

-- Une fiche partielle se fond dans la première fiche complète qui porte la même
-- coordonnée ; celle-ci reprend l'origine de la plus ancienne des deux…
UPDATE "contacts" AS c
SET "source" = p."source",
    "eventId" = p."eventId",
    "eventTitle" = p."eventTitle",
    "eventDate" = p."eventDate",
    "createdAt" = p."createdAt"
FROM (
    SELECT DISTINCT ON (merged."fullId") merged.*
    FROM (
        SELECT DISTINCT ON (o."id") f."id" AS "fullId", o.*
        FROM "contacts" o
        JOIN "contacts" f
          ON f."email" <> '' AND f."phoneKey" <> ''
         AND (
              (o."email" = f."email" AND o."phoneKey" = '')
              OR (o."phoneKey" = f."phoneKey" AND o."email" = '')
         )
        ORDER BY o."id", f."createdAt"
    ) AS merged
    ORDER BY merged."fullId", merged."createdAt"
) AS p
WHERE c."id" = p."fullId" AND p."createdAt" < c."createdAt";

-- … ainsi que son numéro, s'il est le seul à porter l'indicatif…
UPDATE "contacts" AS c
SET "phone" = p."phone"
FROM "contacts" p
WHERE p."email" = '' AND c."email" <> ''
  AND c."phoneKey" <> '' AND c."phoneKey" = p."phoneKey"
  AND p."phone" LIKE '+%' AND c."phone" NOT LIKE '+%';

-- … puis les fiches partielles, devenues inutiles, sont retirées.
DELETE FROM "contacts" o
USING "contacts" f
WHERE f."email" <> '' AND f."phoneKey" <> ''
  AND (
    (o."email" = f."email" AND o."phoneKey" = '')
    OR (o."phoneKey" = f."phoneKey" AND o."email" = '')
  );
