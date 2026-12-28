-- ─────────────────────────────────────────────────────────────────────────────
-- Fin de l'inscription et de l'essai : les comptes deviennent ceux de l'équipe
--
-- À lancer juste après le déploiement du code qui connaît le rôle « editor »
-- (lib/auth/session.js). Avant cette conversion, un compte au rôle « user »
-- ne peut plus se connecter.
--
--   · compte en essai (formule jamais activée) : suspendu, sessions fermées.
--     Ses événements, ses invités et leurs invitations restent ;
--   · compte à formule activée : éditeur. Il voit et modifie TOUS les
--     événements de la plateforme. Vérifier la liste avant de lancer ce
--     fichier : un client n'a pas à y figurer.
--
-- Les administrateurs ne changent pas. Seuls les comptes encore au rôle
-- « user » sont touchés : relancer ce fichier ne suspend pas de nouveau un
-- compte que l'administrateur a réactivé entre-temps.
--
-- La colonne "plan" n'est plus lue par le site. Elle est gardée : elle dit
-- quels comptes étaient activés.
--
-- Appliquée avec :  node --env-file=.env prisma/scripts/apply-sql.mjs prisma/migrations-sql/016-team-accounts.sql
-- ─────────────────────────────────────────────────────────────────────────────

UPDATE "users"
SET "suspended" = true
WHERE "role" = 'user' AND "plan" <> 'premium';

UPDATE "users"
SET "role" = 'editor'
WHERE "role" = 'user';

DELETE FROM "sessions" AS s
USING "users" AS u
WHERE u."id" = s."userId" AND u."suspended";
