/**
 * Assemble la scène d'une invitation immersive en un seul fichier :
 *
 *   node design/immersive/build.mjs ebale
 *
 * design/immersive/<nom>/main.js → public/immersive/<nom>/v1/scene.js
 * Une version publiée ne change plus : pour une évolution, passer à v2.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ESBUILD = "esbuild@0.25.12";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const [name = "ebale", version = "v1"] = process.argv.slice(2);
const target = path.join(root, "public", "immersive", name, version);
const out = path.join(target, "scene.js");

mkdirSync(target, { recursive: true });
execFileSync("npx", [
  "--yes", "--prefer-offline", ESBUILD, `"${path.join(here, name, "main.js")}"`,
  "--bundle", "--minify", "--format=esm", "--target=es2022", "--charset=utf8", "--legal-comments=eof", `--outfile="${out}"`,
], { stdio: "inherit", shell: true });

const code = readFileSync(out);
console.log(`scene.js : ${Math.round(code.length / 1024)} Ko, ${Math.round(gzipSync(code, { level: 9 }).length / 1024)} Ko compressé`);
