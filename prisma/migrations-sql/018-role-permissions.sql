-- ─────────────────────────────────────────────────────────────────────────────
-- Migration : droits des éditeurs, réglés depuis Admin › Permissions
--
-- Entièrement additive : une table.
--
--   · role_permissions   un droit que l'administrateur a donné ou retiré à un
--     rôle. Vide au départ : sans ligne, un droit garde sa valeur d'origine,
--     écrite dans lib/auth/permissions.js.
--
-- À appliquer AVANT de déployer le code qui l'utilise.
--
-- Rejouable : IF NOT EXISTS partout. Les réglages déjà faits sont gardés.
--
-- Appliquée avec :  node --env-file=.env prisma/scripts/apply-sql.mjs prisma/migrations-sql/018-role-permissions.sql
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "role_permissions" (
    "role" TEXT NOT NULL,
    "permission" TEXT NOT NULL,
    "allowed" BOOLEAN NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role", "permission")
);
