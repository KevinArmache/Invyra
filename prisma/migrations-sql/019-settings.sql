-- ─────────────────────────────────────────────────────────────────────────────
-- Migration : réglages de la plateforme, à commencer par les tarifs
--
-- Entièrement additive : une table.
--
--   · settings   un réglage par ligne, en JSON. « pricing » : les tarifs,
--     enregistrés depuis Administration › Tarifs. Vide au départ : sans ligne,
--     les prix restent ceux de lib/pricing/prices.js.
--
-- À appliquer AVANT de déployer le code qui l'utilise. Sans elle, le site garde
-- les prix d'origine et la page Tarifs ne peut rien enregistrer.
--
-- Rejouable : IF NOT EXISTS partout. Les réglages déjà faits sont gardés.
--
-- Appliquée avec :  node --env-file=.env prisma/scripts/apply-sql.mjs prisma/migrations-sql/019-settings.sql
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "settings" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("key")
);
