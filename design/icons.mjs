/**
 * Dessine les icônes d'Invyra à partir du lotus vectoriel (lib/brand/lotus.js)
 * et les écrit dans public/ :
 *
 *   favicon.ico     16, 32 et 48 px, l'onglet du navigateur
 *   icon.svg        le même dessin, pour les navigateurs qui savent le lire
 *   apple-icon.png  écran d'accueil d'un iPhone, en-tête des e-mails
 *   icon-192.png, icon-512.png  écran d'accueil d'Android (app/manifest.js)
 *
 *   node design/icons.mjs
 *
 * En petit, les nervures des pétales se brouillent : l'onglet montre un lotus
 * allégé et un peu plus gras.
 */
import { createRequire } from "node:module";
import { statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { LOTUS_PATHS, LOTUS_VIEWBOX } from "../lib/brand/lotus.js";
import { PALETTE } from "../lib/brand/palette.js";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");
const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");

/** Le lotus sans ses nervures. */
const PETALS = [0, 2, 3, 5, 6].map((index) => LOTUS_PATHS[index]);

/**
 * Une vignette carrée de 100 × 100 : la nuit, et le lotus allumé.
 *
 * @param {number} options.width   largeur du lotus
 * @param {number} [options.round] arrondi des coins
 * @param {number} [options.bold]  graisse ajoutée au tracé
 */
function tile({ paths = LOTUS_PATHS, width, round = 0, bold = 0 }) {
  const scale = width / LOTUS_VIEWBOX.width;
  const left = (100 - width) / 2;
  const top = (100 - LOTUS_VIEWBOX.height * scale) / 2;
  const stroke = bold
    ? ` stroke="${PALETTE.flame}" stroke-width="${bold}" stroke-linejoin="round"`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${round}" fill="${PALETTE.night900}"/><g transform="translate(${left} ${top}) scale(${scale})" fill="${PALETTE.flame}"${stroke}>${paths
    .map((d) => `<path d="${d}"/>`)
    .join("")}</g></svg>`;
}

/** L'image est tracée en grand, puis réduite : les bords restent nets. */
function png(svg, size) {
  return sharp(Buffer.from(svg), { density: 72 * Math.max(4, Math.ceil(size / 100) * 2) })
    .resize(size, size, { kernel: "lanczos3" })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Assemble des PNG en un fichier .ico. */
function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, index) => {
    const at = 6 + index * 16;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map(({ data }) => data)]);
}

const tab = tile({ paths: PETALS, width: 88, round: 22, bold: 2.5 });
const tiny = tile({ paths: PETALS, width: 90, round: 18, bold: 4 });
// Android et iOS découpent eux-mêmes la forme de l'icône : un carré plein, et
// un lotus assez petit pour tenir dans un rond.
const home = tile({ width: 62 });

const files = {
  "favicon.ico": ico(
    await Promise.all(
      [[16, tiny], [32, tab], [48, tab]].map(async ([size, svg]) => ({
        size,
        data: await png(svg, size),
      })),
    ),
  ),
  "icon.svg": tab,
  "apple-icon.png": await png(home, 180),
  "icon-192.png": await png(home, 192),
  "icon-512.png": await png(home, 512),
};

for (const [name, data] of Object.entries(files)) {
  const file = path.join(folder, name);
  writeFileSync(file, data);
  console.log(`${name} : ${(statSync(file).size / 1024).toFixed(1)} Ko`);
}
