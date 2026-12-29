/**
 * Photographie les scènes de l'accueil : les images fixes de public/home, et
 * la place du prénom sur l'enveloppe (lib/home/envelope-name.js).
 *
 *   pnpm dev, puis : node design/3d/stills.mjs [adresse du site] [image…]
 *
 * À refaire quand une scène, un cadrage ou une texture change.
 */
import { createRequire } from "node:module";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SCREENS } from "../../lib/home/framing.js";
import { holdRoom, openBrowser, openRoom } from "./room.mjs";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");

const [site = "http://localhost:3000", ...wanted] = process.argv.slice(2);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const target = path.join(root, "public", "home");
mkdirSync(target, { recursive: true });

/** Moment du récit photographié pour chaque image. */
const MOMENTS = {
  envelope: 0,
  opening: 1.52,
  replies: 2.6,
  arrival: 3.42,
  paper: 4.34,
  memories: 5.3,
  request: 6.3,
  lotus: 8,
  // Pour les adresses inconnues : la porte fermée.
  door: 3.2,
};
const FRAMES = {
  wide: { ...SCREENS.wide, scale: 1.2 },
  upright: { ...SCREENS.upright, scale: 2 },
};

const browser = await openBrowser();
const places = {};

for (const [frame, screen] of Object.entries(FRAMES)) {
  const { width, height } = screen;
  const page = await openRoom(browser, site, screen);

  let loaded = false;
  for (const [scene, time] of Object.entries(MOMENTS)) {
    if (wanted.length > 0 && !wanted.includes(scene)) continue;
    // La salle, la porte et la papeterie se chargent après la table.
    await holdRoom(page, time, loaded ? 700 : 2500);
    loaded = true;
    const shot = await page.screenshot({ type: "png" });
    const file = path.join(target, `${scene}-${frame}.webp`);
    await sharp(shot).webp({ quality: 74, effort: 6 }).toFile(file);
    console.log(`${scene}-${frame} : ${(statSync(file).size / 1024).toFixed(0)} Ko`);
  }

  // Trois coins du cadre d'écriture suffisent : vu de si près, il se projette
  // presque comme un parallélogramme.
  await page.evaluate(() => (window.invyraStage.stage.held = window.invyraStage.stage.shown = 0));
  await new Promise((done) => setTimeout(done, 400));
  places[frame] = await page.evaluate(
    (w, h) => {
      const { scene, camera } = window.invyraStage.three;
      const mesh = scene.getObjectByName("name");
      const { width: across, height: tall } = mesh.geometry.parameters;
      mesh.updateWorldMatrix(true, false);
      const at = (x, y) => {
        // Le papier est bombé et le prénom placé plus haut : on lit la géométrie.
        const positions = mesh.geometry.getAttribute("position");
        let best = 0;
        for (let i = 0, reach = Infinity; i < positions.count; i++) {
          const gap = Math.hypot(positions.getX(i) - x, positions.getY(i) - y);
          if (gap < reach) [reach, best] = [gap, i];
        }
        const point = mesh.position.clone().fromBufferAttribute(positions, best);
        point.applyMatrix4(mesh.matrixWorld).project(camera);
        return [((point.x + 1) / 2) * w, ((1 - point.y) / 2) * h];
      };
      const bottom = mesh.geometry.getAttribute("position").getY(mesh.geometry.getAttribute("position").count - 1);
      const topLeft = at(-across / 2, bottom + tall);
      const topRight = at(across / 2, bottom + tall);
      const bottomLeft = at(-across / 2, bottom);
      return [
        (topRight[0] - topLeft[0]) / 1024, (topRight[1] - topLeft[1]) / 1024,
        (bottomLeft[0] - topLeft[0]) / 288, (bottomLeft[1] - topLeft[1]) / 288,
        ...topLeft,
      ].map((value) => Math.round(value * 10_000) / 10_000);
    },
    width, height,
  );
  await page.close();
}
await browser.close();

const lines = Object.entries(places).map(
  ([frame, matrix]) =>
    `  ${frame}: { viewBox: [0, 0, ${FRAMES[frame].width}, ${FRAMES[frame].height}], matrix: [${matrix.join(", ")}] },`,
);
writeFileSync(
  path.join(root, "lib", "home", "envelope-name.js"),
  `/**
 * Place du prénom sur la photo de l'enveloppe, pour chaque cadrage : du cadre
 * où la plume écrit (1024 × 288) vers l'image. Écrit par design/3d/stills.mjs.
 */
export const ENVELOPE_NAME = {
${lines.join("\n")}
};
`,
);
