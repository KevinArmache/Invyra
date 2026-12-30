/**
 * Compresse les modèles exportés par Blender (design/3d/build/*.glb) vers
 * public/3d, au format meshopt.
 *
 *   node design/3d/optimize.mjs [nom…]
 *
 * gltf-transform n'est pas une dépendance du projet : npx le télécharge.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(here, "build");
const target = path.join(here, "..", "..", "public", "3d");
mkdirSync(target, { recursive: true });

const wanted = process.argv.slice(2);
const names = readdirSync(source)
  .filter((file) => file.endsWith(".glb"))
  .map((file) => file.slice(0, -4))
  .filter((name) => wanted.length === 0 || wanted.includes(name));

for (const name of names) {
  const from = path.join(source, `${name}.glb`);
  const to = path.join(target, `${name}.glb`);
  // Positions sur 14 bits : au dixième de millimètre près sur la table.
  execFileSync(
    "npx",
    ["--yes", "@gltf-transform/cli@4.5.1", "meshopt", from, to, "--level", "high",
      "--quantize-position", "14", "--quantize-normal", "10", "--quantize-texcoord", "14"],
    { stdio: ["ignore", "ignore", "inherit"], shell: process.platform === "win32" },
  );
  console.log(`${name} : ${(statSync(from).size / 1024).toFixed(0)} Ko -> ${(statSync(to).size / 1024).toFixed(0)} Ko`);
}
