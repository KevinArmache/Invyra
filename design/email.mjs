/**
 * Images de l'en-tête des e-mails (lib/email/layout.js), dans public/brand :
 *
 *   email-letterhead.jpg  la marque et le pli cacheté, pour les annonces
 *   email-logo.png        la marque seule, pour les autres e-mails
 *
 *   node design/email.mjs
 *
 * Gmail et Outlook ne chargent pas les polices du site : le nom y est une
 * image. Elle a son propre fond, pour rester lisible quand une messagerie
 * retourne les couleurs en mode sombre.
 */
import { createRequire } from "node:module";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { LOTUS_PATHS, LOTUS_VIEWBOX } from "../lib/brand/lotus.js";
import { PALETTE } from "../lib/brand/palette.js";
import { openBrowser } from "./3d/room.mjs";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = (file, type) =>
  `data:${type};base64,${readFileSync(path.join(root, file)).toString("base64")}`;

const imbue = data("lib/pdf/fonts/Imbue-Light.ttf", "font/ttf");
const scene = data("public/home/envelope-wide.webp", "image/webp");

/** La marque : le lotus allumé et le nom, comme components/common/BrandMark.jsx. */
const brand = ({ mark, name, gap }) =>
  `<div style="display:flex;align-items:center;gap:${gap}px"><svg viewBox="0 0 ${LOTUS_VIEWBOX.width} ${LOTUS_VIEWBOX.height}" height="${mark}" fill="${PALETTE.flame}">${LOTUS_PATHS.map((d) => `<path d="${d}"/>`).join("")}</svg><span style="font-size:${name}px;line-height:1;color:${PALETTE.ivory}">Invyra</span></div>`;

const IMAGES = {
  "email-letterhead.jpg": {
    size: { width: 600, height: 210 },
    // Le pli et la bougie à droite ; à gauche, la nuit où se pose la marque.
    html: `<img src="${scene}" style="position:absolute;width:640px;left:-40px;top:-94px"><div style="position:absolute;inset:0;background:linear-gradient(to right, ${PALETTE.night900} 24%, transparent 46%)"></div><div style="position:absolute;inset:0 auto 0 44px;display:flex;align-items:center">${brand({ mark: 34, name: 50, gap: 12 })}</div>`,
    write: (image) => image.jpeg({ quality: 84, mozjpeg: true }),
  },
  "email-logo.png": {
    size: { width: 136, height: 52 },
    html: `<div style="position:absolute;inset:0;display:flex;align-items:center">${brand({ mark: 28, name: 40, gap: 10 })}</div>`,
    write: (image) => image.png({ palette: true, colours: 64, compressionLevel: 9 }),
  },
};

const browser = await openBrowser();
const page = await browser.newPage();
for (const [name, { size, html, write }] of Object.entries(IMAGES)) {
  await page.setViewport({ ...size, deviceScaleFactor: 4 });
  await page.setContent(
    `<style>@font-face{font-family:Imbue;src:url(${imbue})}body{margin:0;overflow:hidden;background:${PALETTE.night900};font-family:Imbue}</style>${html}`,
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
  });
  const shot = await page.screenshot({ type: "png" });
  const file = path.join(root, "public/brand", name);
  await write(sharp(shot).resize(size.width * 2, size.height * 2)).toFile(file);
  console.log(`${name} : ${(statSync(file).size / 1024).toFixed(1)} Ko`);
}
await browser.close();
