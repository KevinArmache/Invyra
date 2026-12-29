import { clampSeats } from "@/lib/tickets";

/**
 * Lecture d'une liste d'invités : fichier CSV ou lignes collées depuis un
 * tableur. Module pur, côté client.
 */

const HEADER_WORDS = ["nom", "name", "email", "e-mail", "mail"];

/**
 * Découpe une ligne en respectant les guillemets : un tableur exporte
 * `"Dupont, Marie"` dès qu'un nom contient une virgule. Les guillemets
 * doublés (`""`) valent un guillemet. Séparateurs admis : virgule,
 * point-virgule, tabulation.
 */
function splitRow(line) {
  const fields = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];

    if (inQuotes) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          current += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === "," || char === ";" || char === "\t") {
      fields.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  fields.push(current);
  return fields.map((field) => field.trim());
}

/** Une première ligne qui ne contient que des intitulés est un en-tête. */
function looksLikeHeader(fields) {
  const [first, second] = fields;
  if (!second || second.includes("@")) return false;
  return HEADER_WORDS.some((word) => first.toLowerCase().includes(word));
}

/**
 * Invités lisibles et lignes refusées, chacun avec son numéro (`line`) et la
 * ligne d'origine (`row`). Les erreurs sont des descripteurs, traduits à
 * l'affichage.
 *
 * @returns {{
 *   guests: Array<{ name, email, phone, seats, line, row }>,
 *   errors: Array<{ key, email?, line, row }>,
 * }}
 */
export function parseGuestRows(text) {
  const rows = text
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/)
    .filter((row) => row.trim().length > 0);

  const guests = [];
  const errors = [];

  rows.forEach((row, index) => {
    const fields = splitRow(row);
    if (index === 0 && looksLikeHeader(fields)) return;

    const origin = { line: index + 1, row };
    const [name, email, phone, seats] = fields;
    if (!name || !email) {
      errors.push({ key: "error_missing", ...origin });
      return;
    }
    if (!email.includes("@") || email.startsWith("@") || email.endsWith("@")) {
      errors.push({ key: "error_email", email, ...origin });
      return;
    }
    guests.push({
      name,
      email,
      phone: phone || null,
      // Une place par défaut, invité compris.
      seats: seats ? clampSeats(seats) : 1,
      ...origin,
    });
  });

  return { guests, errors };
}

/**
 * Texte d'un fichier. Excel enregistre souvent ses CSV en Windows-1252 : lus
 * en UTF-8, « Grâce » y perdrait son accent.
 */
export async function readGuestFile(file) {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
