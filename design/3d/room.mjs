/**
 * Ouvre l'accueil dans un navigateur et y tient la salle en place, pour la
 * photographier (stills.mjs, share.mjs).
 *
 * La page doit tourner en développement : c'est là que la scène se laisse
 * piloter (components/home/stage/Stage.jsx).
 */
import puppeteer from "puppeteer-core";

import { SCENES } from "../../lib/home/story.js";

export function openBrowser() {
  return puppeteer.launch({
    executablePath:
      process.env.CHROME_EXECUTABLE_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
    args: ["--enable-gpu", "--ignore-gpu-blocklist", "--hide-scrollbars"],
  });
}

/** L'accueil, textes cachés, la salle prête à être photographiée. */
export async function openRoom(browser, site, { width, height, scale }) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: scale });
  await page.evaluateOnNewDocument(() => window.localStorage.setItem("invyra_scene", "full"));
  await page.goto(site, { waitUntil: "load", timeout: 90_000 });
  await page.waitForFunction(() => document.documentElement.dataset.stage === "ready", { timeout: 60_000 });
  // Aussi fine que l'image, au-delà de ce que la page demande.
  await page.evaluate((dpr) => window.invyraStage.three.setDpr(dpr), scale);
  await page.addStyleTag({
    content: "header, main, .veil { visibility: hidden !important } nextjs-portal { display: none !important }",
  });
  return page;
}

/** Arrête le récit à un moment (2.5 : milieu de la troisième scène). */
export async function holdRoom(page, time, wait) {
  await page.evaluate((held, scenes) => {
    const { stage } = window.invyraStage;
    stage.held = stage.shown = held;
    // Le prénom s'écrit par-dessus l'image, dans la page.
    stage.written = 0;
    // La page suit : la carte en 3D vise le cadre où elle se pose.
    const index = Math.min(scenes.length - 1, Math.floor(held));
    const { top, height } = document.getElementById(scenes[index]).getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + top + height * (held - index), behavior: "instant" });
  }, time, SCENES);
  await new Promise((done) => setTimeout(done, wait));
}
