/**
 * Crée l'accès d'un administrateur, ou le lui rend.
 *
 *   node --env-file=.env prisma/scripts/create-admin.mjs adresse@exemple.com "Nom complet"
 *
 * Personne ne s'inscrit : les comptes se créent depuis Admin › Équipe. Ce
 * script sert quand aucun administrateur ne peut le faire : premier compte
 * d'une base neuve, ou mot de passe perdu par le seul administrateur.
 *
 * Un compte existant devient administrateur et actif, avec un nouveau mot de
 * passe ; ses sessions et son lien d'activation en attente sont fermés. Le mot
 * de passe n'est affiché qu'ici, et se change dans les paramètres.
 *
 * SQL brut avec `pg`, comme migrate-passwords.mjs : le client Prisma généré
 * est du TypeScript que Node n'importe pas tel quel.
 */
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { customAlphabet } from "nanoid";
import pg from "pg";

const email = process.argv[2]?.trim().toLowerCase();
const name = process.argv[3]?.trim() || null;
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error(
    'Usage : node --env-file=.env prisma/scripts/create-admin.mjs adresse@exemple.com "Nom complet"',
  );
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL est absent de l'environnement.");
  process.exit(1);
}

// Même forme et même hachage que lib/auth/access.js et lib/auth/server.js.
const block = customAlphabet("23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ", 4);
const password = [block(), block(), block()].join("-");

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

async function main() {
  const hash = await bcrypt.hash(password, 12);
  await client.connect();
  await client.query("BEGIN");
  let user;
  try {
    const { rows } = await client.query(
      `INSERT INTO users (id, email, name, role, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'admin', NOW(), NOW())
       ON CONFLICT (email) DO UPDATE
       SET role = 'admin', suspended = false, password = NULL,
           name = COALESCE($3, users.name), "updatedAt" = NOW()
       RETURNING id, (id = $1) AS created`,
      [randomUUID(), email, name],
    );
    user = rows[0];
    await client.query(
      `INSERT INTO accounts (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
       VALUES ($1, $2, 'credential', $2, $3, NOW(), NOW())
       ON CONFLICT ("providerId", "accountId") DO UPDATE
       SET password = EXCLUDED.password, "updatedAt" = NOW()`,
      [randomUUID(), user.id, hash],
    );
    await client.query(`DELETE FROM sessions WHERE "userId" = $1`, [user.id]);
    await client.query(`DELETE FROM verifications WHERE value = $1`, [user.id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }

  console.log(user.created ? "Administrateur créé." : "Compte existant : administrateur, actif.");
  console.log(`E-mail : ${email}`);
  console.log(`Mot de passe : ${password}`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => client.end());
