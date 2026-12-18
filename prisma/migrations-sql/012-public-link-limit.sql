-- ─────────────────────────────────────────────────────────────────────────────
-- Migration : limite d'inscriptions du lien unique
--
--   · events.publicMaxGuests   inscriptions que le lien unique accepte au
--                              plus. L'hôte la fixe avant d'activer le lien ;
--                              une fois atteinte, la page /join affiche
--                              « complet ». Null pour un lien activé avant
--                              cette migration : il reste ouvert sans limite
--                              tant que l'hôte n'en fixe pas une.
--
-- Rejouable : IF NOT EXISTS.
--
-- Appliquée avec :  node --env-file=.env prisma/scripts/apply-sql.mjs prisma/migrations-sql/012-public-link-limit.sql
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE "events" ADD COLUMN IF NOT EXISTS "publicMaxGuests" INTEGER;
