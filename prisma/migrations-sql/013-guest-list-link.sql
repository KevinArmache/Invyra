-- ─────────────────────────────────────────────────────────────────────────────
-- Migration : lien de partage de la liste des invités
--
--   · events.guestListToken   jeton secret de /guest-list/<jeton>, page en
--                             lecture seule que l'hôte partage avec des
--                             personnes sans compte (protocole, famille…) :
--                             noms, personnes et réponses, sans coordonnées.
--                             Créé à la demande, régénérable (l'ancien lien
--                             cesse de fonctionner), null quand l'hôte le
--                             désactive.
--
-- Rejouable : IF NOT EXISTS.
--
-- Appliquée avec :  node --env-file=.env prisma/scripts/apply-sql.mjs prisma/migrations-sql/013-guest-list-link.sql
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "guestListToken" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "events_guestListToken_key" ON "events"("guestListToken");
