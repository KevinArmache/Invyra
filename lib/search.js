/**
 * Un texte tel qu'on le cherche : sans accents ni majuscules. « Bénédicte » se
 * trouve en tapant « bene ».
 *
 * Module pur, importable côté serveur comme côté client.
 */
export function plain(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}
