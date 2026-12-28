-- ─────────────────────────────────────────────────────────────────────────────
-- Migration : e-mails d'annonce envoyés aux contacts invités
--
-- Entièrement additive : une colonne et une table.
--
--   · email_campaigns.contactFilter   pour l'audience "contacts" : l'origine
--     choisie (événements, et comment les contacts ont été obtenus), gardée
--     avec les titres pour l'historique. NULL pour les envois aux comptes.
--
--   · email_optouts                   adresses qui ne veulent plus recevoir
--     d'annonces. Par adresse et non par fiche : le choix tient même si la
--     personne a plusieurs fiches, ou si sa fiche est supprimée puis
--     recréée par une nouvelle invitation.
--
-- À appliquer AVANT de déployer le code qui l'utilise.
--
-- Rejouable : IF NOT EXISTS partout.
--
-- Appliquée avec :  node --env-file=.env prisma/scripts/apply-sql.mjs prisma/migrations-sql/017-contact-emails.sql
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE "email_campaigns" ADD COLUMN IF NOT EXISTS "contactFilter" JSONB;

CREATE TABLE IF NOT EXISTS "email_optouts" (
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_optouts_pkey" PRIMARY KEY ("email")
);
