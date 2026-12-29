/**
 * Compresse les modèles exportés par Blender (design/3d/build/*.glb) vers
 * public/3d, au format meshopt.
 *
 *   node design/3d/optimize.mjs [nom…]
 *   node design/3d/optimize.mjs --immersive=ebale
 *
 * La seconde forme réunit les modèles d'une invitation immersive
 * (design/3d/build/<nom>/*.glb) dans public/immersive/<nom>/v1/models.glb.gz.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const here = path.dirname(fileURLToPath(import.meta.url));
const build = path.join(here, "build");
const site = path.join(here, "..", "..", "public");

const args = process.argv.slice(2);
const immersive = args.find((arg) => arg.startsWith("--immersive="))?.split("=")[1];
const wanted = args.filter((arg) => !arg.startsWith("--"));

function transform(...options) {
  // gltf-transform n'est pas une dépendance du projet : npx le télécharge.
  execFileSync("npx", ["--yes", "--prefer-offline", "@gltf-transform/cli@4.5.1", ...options], {
    stdio: ["ignore", "ignore", "inherit"],
    shell: process.platform === "win32",
  });
}

function compress(name, from, to, positions, normals) {
  transform("meshopt", from, to, "--level", "high",
    "--quantize-position", positions, "--quantize-normal", normals, "--quantize-texcoord", "14");
  console.log(`${name} : ${(statSync(from).size / 1024).toFixed(0)} Ko -> ${(statSync(to).size / 1024).toFixed(0)} Ko`);
}

const models = (folder) =>
  readdirSync(folder).filter((file) => file.endsWith(".glb") && !file.startsWith("models.")).map((file) => file.slice(0, -4));

if (immersive) {
  // Un seul fichier : une seule requête sur téléphone.
  const source = path.join(build, immersive);
  const target = path.join(site, "immersive", immersive, "v1");
  mkdirSync(target, { recursive: true });
  const all = path.join(source, "models.glb");
  transform("merge", ...models(source).map((name) => path.join(source, `${name}.glb`)), all, "--merge-scenes");
  const small = path.join(source, "models.min.glb");
  compress(immersive, all, small, "12", "8");
  // Rangé en gzip : tous les hébergeurs ne compressent pas ce format.
  const packed = gzipSync(readFileSync(small), { level: 9 });
  writeFileSync(path.join(target, "models.glb.gz"), packed);
  console.log(`models.glb.gz : ${(packed.length / 1024).toFixed(0)} Ko`);
} else {
  const target = path.join(site, "3d");
  mkdirSync(target, { recursive: true });
  for (const name of models(build).filter((name) => wanted.length === 0 || wanted.includes(name))) {
    // Positions sur 14 bits : au dixième de millimètre près sur la table.
    compress(name, path.join(build, `${name}.glb`), path.join(target, `${name}.glb`), "14", "10");
  }
}
