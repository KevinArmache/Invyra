import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Font } from "@react-pdf/renderer";

/**
 * Polices du site dans les PDF : versions fixes d'Imbue, Commissioner, Pinyon
 * Script et Geist Mono, sous licence libre (lib/pdf/fonts/OFL.txt).
 *
 * Les chemins sont écrits en entier : c'est ainsi que le build repère les
 * fichiers à embarquer avec les routes qui en ont besoin.
 */
const FILES = {
  Imbue: [[join(process.cwd(), "lib/pdf/fonts/Imbue-Light.ttf"), 400]],
  Commissioner: [
    [join(process.cwd(), "lib/pdf/fonts/Commissioner-Regular.ttf"), 400],
    [join(process.cwd(), "lib/pdf/fonts/Commissioner-SemiBold.ttf"), 700],
  ],
  "Pinyon Script": [[join(process.cwd(), "lib/pdf/fonts/PinyonScript-Regular.ttf"), 400]],
  "Geist Mono": [[join(process.cwd(), "lib/pdf/fonts/GeistMono-Medium.ttf"), 400]],
};

const BRAND_FONTS = {
  title: "Imbue",
  text: "Commissioner",
  script: "Pinyon Script",
  code: "Geist Mono",
};

/** Les polices que tout PDF connaît : un billet sort même sans les nôtres. */
const STANDARD_FONTS = {
  title: "Times-Roman",
  text: "Helvetica",
  script: "Times-Italic",
  code: "Courier",
};

// Pas de césure : textkit ajoute un « - » à chaque coupure de mot, ce qui
// fausserait une adresse e-mail ou un nom. Les lignes se coupent aux espaces.
Font.registerHyphenationCallback((word) => [word]);

async function register() {
  for (const [family, files] of Object.entries(FILES)) {
    const fonts = await Promise.all(
      files.map(async ([file, fontWeight]) => ({
        src: `data:font/ttf;base64,${(await readFile(file)).toString("base64")}`,
        fontWeight,
      })),
    );
    Font.register({ family, fonts });
  }
  return BRAND_FONTS;
}

let loading;

/**
 * Familles à utiliser dans un PDF, chargées une fois par instance.
 *
 * @returns {Promise<{ title: string, text: string, script: string, code: string }>}
 */
export function pdfFonts() {
  loading ??= register().catch((error) => {
    console.error("[PDF] Polices du site introuvables :", error.message);
    return STANDARD_FONTS;
  });
  return loading;
}
