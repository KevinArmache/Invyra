-- ─────────────────────────────────────────────────────────────────────────────
-- Migration : répertoire des contacts invités
--
-- Entièrement additive : une table.
--
--   · contacts   e-mail et téléphone de chaque invité, ajouté par l'hôte ou
--                inscrit par le lien unique, avec l'événement où le contact a
--                été obtenu (voir lib/guests/contacts.js).
--
-- Une fiche survit à la suppression de l'invité, de l'événement et du compte
-- de l'hôte : rien ne la relie à guests ni à users, et supprimer l'événement
-- ne fait que vider contacts.eventId. Le titre et la date de l'événement sont
-- copiés dans la fiche.
--
-- email et phoneKey valent '' et non NULL quand ils manquent : Postgres ne
-- verrait pas deux NULL comme un doublon.
--
-- À appliquer AVANT de déployer le code qui l'utilise : ajouter un invité
-- écrit dans cette table. Les invités déjà en base sont repris ensuite par
-- 015-contacts-backfill.sql.
--
-- Rejouable : IF NOT EXISTS partout.
--
-- Appliquée avec :  node --env-file=.env prisma/scripts/apply-sql.mjs prisma/migrations-sql/014-contacts.sql
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "contacts" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "phoneKey" TEXT NOT NULL DEFAULT '',
    "source" TEXT NOT NULL DEFAULT 'host',
    "eventId" TEXT,
    "eventTitle" TEXT NOT NULL,
    "eventDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "contacts_eventId_fkey" FOREIGN KEY ("eventId")
        REFERENCES "events" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "contacts_email_phoneKey_key"
    ON "contacts" ("email", "phoneKey");
CREATE INDEX IF NOT EXISTS "contacts_phoneKey_idx" ON "contacts" ("phoneKey");
CREATE INDEX IF NOT EXISTS "contacts_eventId_idx" ON "contacts" ("eventId");
CREATE INDEX IF NOT EXISTS "contacts_createdAt_idx" ON "contacts" ("createdAt");
