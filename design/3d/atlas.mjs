/**
 * Assemble l'image des papiers et des photos posés sur la table d'accueil
 * (public/3d/papers.webp) et le masque de leur dorure (papers-foil.webp).
 *
 *   node design/3d/atlas.mjs
 *
 * Sources dans design/3d/papers : `<id>.webp`, et `<id>.foil.webp` pour les
 * modèles dorés (le calque « foil » du moteur d'impression, noir sur blanc).
 * Les places sont lues dans components/home/stage/atlas.js.
 */
import { createRequire } from "node:module";
import { statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ATLAS, ATLAS_SIDE } from "../../components/home/stage/atlas.js";

// sharp vient avec Next : pas une dépendance de plus.
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");

const here = path.dirname(fileURLToPath(import.meta.url));
const source = (name) => path.join(here, "papers", `${name}.webp`);
const target = (name) => path.join(here, "..", "..", "public", "3d", `${name}.webp`);

/** Bord recopié autour de chaque image : pas de liseré quand elle rapetisse. */
const EDGE = 6;

async function sheet(entries, name, background, scale, quality) {
  const parts = await Promise.all(
    entries.map(async ([file, [x, y, width, height]]) => ({
      input: await sharp(source(file))
        .resize(width, height, { fit: "fill" })
        .extend({ top: EDGE, bottom: EDGE, left: EDGE, right: EDGE, extendWith: "copy" })
        .toBuffer(),
      left: x - EDGE,
      top: y - EDGE,
    })),
  );
  const canvas = sharp({
    create: { width: ATLAS_SIDE, height: ATLAS_SIDE, channels: 3, background },
  }).composite(parts);
  const side = ATLAS_SIDE * scale;
  await sharp(await canvas.png().toBuffer())
    .resize(side, side)
    .webp({ quality, effort: 6 })
    .toFile(target(name));
  console.log(`${name} : ${(statSync(target(name)).size / 1024).toFixed(0)} Ko`);
}

const papers = Object.entries(ATLAS);
await Promise.all([
  sheet(papers.map(([id, { box }]) => [id, box]), "papers", "#efe6d2", 1, 80),
  sheet(
    papers.filter(([, { foil }]) => foil).map(([id, { box }]) => [`${id}.foil`, box]),
    "papers-foil", "#ffffff", 0.5, 70,
  ),
]);
