/**
 * Un refus attendu d'une server action : e-mail déjà pris, limite trop basse…
 *
 * En production, Next remplace le message de toute exception par une phrase
 * technique en anglais. Un refus revient donc à l'écran comme une valeur,
 * `{ error: code, values }`, que `refusalText` traduit (clés `errors.*`). Les
 * erreurs imprévues restent des exceptions : l'écran dit seulement que
 * l'action n'a pas abouti, et le serveur en garde la trace.
 *
 * Module pur, importable côté serveur comme côté client.
 */
export class Refusal extends Error {
  constructor(code, values = {}) {
    super(code);
    this.name = "Refusal";
    this.code = code;
    this.values = values;
  }
}

/** Exécute le travail d'une action ; un refus devient `{ error, values }`. */
export async function refusable(work) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof Refusal) return { error: error.code, values: error.values };
    throw error;
  }
}

/** Phrase d'un refus, dans la langue de la personne. */
export function refusalText({ error, values = {} }, t) {
  const key = `errors.${error}`;
  const text = t(key);
  if (text === key) return t("common.error");
  return text.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}
