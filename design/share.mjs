/**
 * Images de partage : ce qu'une messagerie ou un réseau montre sous un lien
 * vers le site (public/share, voir lib/seo.js), et le logo que lisent les
 * moteurs de recherche (public/logo.png).
 *
 *   pnpm dev, puis : node design/share.mjs [adresse du site] [image…]
 *
 * Chaque image est une scène de l'accueil, prise en direct, avec la marque.
 * Aucune phrase : elle vaut dans les deux langues.
 */
import { createRequire } from "node:module";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { LOTUS_PATHS, LOTUS_VIEWBOX } from "../lib/brand/lotus.js";
import { PALETTE } from "../lib/brand/palette.js";
import { holdRoom, openBrowser, openRoom } from "./3d/room.mjs";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");

const [site = "http://localhost:3000", ...wanted] = process.argv.slice(2);
const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
mkdirSync(path.join(folder, "share"), { recursive: true });

const SIZE = { width: 1200, height: 630 };

/**
 * Moment du récit de chaque image. `zoom` rapproche d'un point, donné en
 * fractions de l'image.
 */
const SHOTS = {
  home: { time: 0 },
  templates: { time: 1.42 },
  stationery: { time: 4.34 },
  "business-cards": { time: 4.34, zoom: { by: 3.1, x: 0.752, y: 0.752 } },
};

const lotus = (color, width) =>
  `<svg viewBox="0 0 ${LOTUS_VIEWBOX.width} ${LOTUS_VIEWBOX.height}" width="${width}" fill="${color}" style="display:block">${LOTUS_PATHS.map((d) => `<path d="${d}"/>`).join("")}</svg>`;

/** La marque, à gauche, dans la police de la page. */
const brand = `<div id="share-brand" style="position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;justify-content:center;gap:26px;padding-left:92px;background:linear-gradient(to right, rgb(10 21 18 / .96), rgb(10 21 18 / .84) 26%, rgb(10 21 18 / 0) 54%);">
  ${lotus(PALETTE.flame, 118)}
  <span style="font-family:var(--font-display);font-weight:300;font-size:148px;line-height:.86;letter-spacing:-.02em;color:${PALETTE.ivory}">Invyra</span>
</div>`;

const browser = await openBrowser();
const keep = (name) => wanted.length === 0 || wanted.includes(name);

async function save(image, name) {
  const file = path.join(folder, name);
  await image.toFile(file);
  console.log(`${name} : ${(statSync(file).size / 1024).toFixed(0)} Ko`);
}

const page = await openRoom(browser, site, { ...SIZE, scale: 2 });
await page.evaluate((html) => document.body.insertAdjacentHTML("beforeend", html), brand);
// À chaque image, la caméra calcule sa projection, la décale (stage/camera.js),
// puis en copie l'inverse : le zoom s'ajoute à cette seconde copie.
await page.evaluate(() => {
  const { camera } = window.invyraStage.three;
  const inverse = camera.projectionMatrixInverse;
  const crop = camera.projectionMatrix.clone();
  window.shareZoom = ({ by, x, y }) => {
    const [cx, cy] = [2 * x - 1, 1 - 2 * y];
    crop.set(by, 0, 0, -by * cx, 0, by, 0, -by * cy, 0, 0, 1, 0, 0, 0, 0, 1);
  };
  const copy = inverse.copy.bind(inverse);
  let copies = 0;
  inverse.copy = (matrix) => copy(++copies % 2 === 0 ? matrix.premultiply(crop) : matrix);
});

let loaded = false;
for (const [name, { time, zoom = { by: 1, x: 0.5, y: 0.5 } }] of Object.entries(SHOTS)) {
  if (!keep(name)) continue;
  await page.evaluate((value) => window.shareZoom(value), zoom);
  await holdRoom(page, time, loaded ? 1200 : 4000);
  loaded = true;
  const shot = await page.screenshot({ type: "png" });
  await save(
    sharp(shot).resize(SIZE.width, SIZE.height).jpeg({ quality: 84, mozjpeg: true }),
    `share/${name}.jpg`,
  );
}

if (keep("logo")) {
  // Carré, sur la nuit : lisible sur le blanc d'une page de résultats.
  await page.setViewport({ width: 600, height: 600, deviceScaleFactor: 2 });
  await page.evaluate(
    (mark, night, ivory) => {
      const block = document.getElementById("share-brand");
      block.style.cssText = `position:fixed;inset:0;z-index:99;display:grid;place-content:center;justify-items:center;gap:34px;background:${night}`;
      block.innerHTML = `${mark}<span style="font-family:var(--font-display);font-weight:300;font-size:176px;line-height:.8;letter-spacing:-.02em;color:${ivory}">Invyra</span>`;
    },
    lotus(PALETTE.flame, 230), PALETTE.night900, PALETTE.ivory,
  );
  await new Promise((done) => setTimeout(done, 300));
  const shot = await page.screenshot({ type: "png" });
  await save(sharp(shot).resize(800, 800).png({ palette: true, colours: 64, compressionLevel: 9 }), "logo.png");
}
await browser.close();
