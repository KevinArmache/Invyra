/**
 * Images fixes d'une invitation immersive, prises dans la scène elle-même :
 *
 *   node design/immersive/stills.mjs ebale
 *
 * → public/immersive/<nom>/v1/<scène>-p.webp (téléphone) et -l.webp (écran large)
 *
 * Elles servent d'arrière-plan à l'ouverture, au chargement de la 3D, aux
 * téléphones modestes, à la vignette et au PDF. À refaire après chaque
 * build.mjs qui change l'image. Les noms n'y sont pas : la page les écrit.
 */
import { readFileSync, statSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { openBrowser } from "../3d/room.mjs";

const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const [name = "ebale", version = "v1"] = process.argv.slice(2);
const target = path.join(root, "public", "immersive", name, version);

/** Où l'on se trouve sur le fleuve, pour chaque image. */
const SCENES = {
  names: "0",
  sail: "22",
  dock1: "river.docks[0].s - 5.2",
  dock2: "river.docks[1].s - 5.2",
  dock3: "river.docks[2].s - 5.2",
  shore: "river.GALLERY_AT + 4",
  arrival: "river.PAVILION_AT - (innerWidth < innerHeight ? 19.5 : 13.5)",
};
const SCREENS = {
  p: { width: 390, height: 844, ratio: 2, out: 720, quality: 58 },
  l: { width: 1440, height: 810, ratio: 1.25, out: 1600, quality: 58 },
};

const TYPES = { ".js": "text/javascript", ".webp": "image/webp", ".gz": "application/octet-stream" };
const PAGE = `<!doctype html><meta charset="utf-8"><style>body{margin:0}#c{position:fixed;inset:0;overflow:hidden}</style><div id="c"><canvas></canvas></div>
<script type="module">
import { start } from "/scene.js";
try {
  const stops = [1, 2, 3, 4].map(() => document.createElement("li"));
  window.stage = await start({
    canvas: document.querySelector("canvas"), base: "/", photo: "",
    page: { names: [" "], family: "serif", blocks: { stops } },
    palette: ${JSON.stringify(palette())},
  });
  window.ready = true;
} catch (error) { window.ready = String(error.stack); }
</script>`;

/** Les couleurs du modèle, telles que son CSS les déclare. */
function palette() {
  const css = readFileSync(path.join(root, "prisma", "templates", name, "style.css"), "utf8");
  const read = (variable) => new RegExp(`${variable}\\s*:\\s*(#[0-9a-f]{6})`, "i").exec(css)[1];
  return {
    night: read("--c-background"), lantern: read("--c-accent"), ivory: read("--c-text"),
    sky: read("--sky"), evening: read("--evening"), horizon: read("--horizon"), sun: read("--sun"),
  };
}

const server = http.createServer((request, response) => {
  if (request.url === "/") {
    response.setHeader("content-type", "text/html");
    response.end(PAGE);
    return;
  }
  try {
    const file = path.join(target, path.basename(request.url));
    const body = readFileSync(file);
    response.setHeader("content-type", TYPES[path.extname(file)] ?? "application/octet-stream");
    response.end(body);
  } catch {
    response.statusCode = 404;
    response.end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

async function photograph(suffix, screen) {
  const browser = await openBrowser();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: screen.width, height: screen.height, deviceScaleFactor: screen.ratio });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => window.ready, { timeout: 60_000 });
    const ready = await page.evaluate(() => window.ready);
    if (ready !== true) throw new Error(ready);
    for (const [scene, at] of Object.entries(SCENES)) {
      await page.evaluate((code) => {
        const { river } = window.stage;
        window.stage.shot(new Function("river", `return ${code}`)(river), { letters: false });
      }, at);
      const file = path.join(target, `${scene}-${suffix}.webp`);
      await sharp(await page.screenshot({ type: "png" })).resize({ width: screen.out }).webp({ quality: screen.quality, effort: 6 }).toFile(file);
      console.log(`${path.basename(file)} : ${Math.round(statSync(file).size / 1024)} Ko`);
    }
  } finally {
    await browser.close();
  }
}

try {
  await Promise.all(Object.entries(SCREENS).map(([suffix, screen]) => photograph(suffix, screen)));
} finally {
  server.close();
}
