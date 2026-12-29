import { languageTag } from "@/lib/i18n/config";
import { dotted } from "@/lib/i18n/typography";
import { BUSINESS_TIME_ZONE } from "@/lib/site";

/**
 * Jour d'un événement en toutes lettres (« Samedi 19 décembre 2026 »), pour
 * le billet, le PDF du billet et l'écran d'accueil.
 *
 * Lu en UTC : les dates d'événement sont enregistrées à minuit UTC (voir
 * createEvent). Module pur, importable côté serveur comme côté client.
 *
 * @param {Date|string|null} eventDate
 * @param {string} [locale]  "fr" ou "en"
 * @returns {string|null}
 */
export function eventDayLabel(eventDate, locale = "fr") {
  if (!eventDate) return null;
  const date = new Date(eventDate);
  if (Number.isNaN(date.getTime())) return null;
  const label = date.toLocaleDateString(languageTag(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * L'heure d'un événement ou d'une étape, telle qu'on l'écrit : « 18 h 30 »,
 * « 20 h » (« 6:30 pm », « 8 pm » en anglais). Un texte plus libre (« dès 18 h ») reste comme l'hôte l'a écrit.
 */
export function timeLabel(text, locale = "fr") {
  const clock = exactClock(text);
  if (!clock) return text ?? "";
  const label = clockLabel(`1970-01-01T${clock}:00Z`, locale, "UTC");
  return locale === "en" ? label.replace(":00", "") : label.replace(/\u00a000$/, "");
}

/** Jour et heure d'un événement : « Samedi 19 décembre 2026 · 18 h 30 ». */
export function eventMoment(event, locale = "fr") {
  return dotted([eventDayLabel(event.eventDate, locale), timeLabel(event.time, locale)]);
}

/**
 * Heure « 18 h 42 » d'un horodatage (arrivée d'un invité). Sur un téléphone, à
 * son heure ; sur le serveur, qui vit en UTC, passez BUSINESS_TIME_ZONE.
 */
export function clockLabel(value, locale = "fr", timeZone = undefined) {
  if (!value) return "";
  const clock = new Date(value).toLocaleTimeString(languageTag(locale), {
    hour: "numeric",
    minute: "2-digit",
    hour12: locale === "en",
    timeZone,
  });
  return locale === "en" ? clock : clock.replace(/^0(?=\d)/, "").replace(":", "\u00a0h\u00a0");
}

/**
 * Jour et heure d'un horodatage : « 19 déc. à 18 h 42 ». Même règle que
 * clockLabel pour le fuseau.
 */
export function momentLabel(value, locale = "fr", timeZone = undefined) {
  if (!value) return "";
  const day = shortDate(value, locale, { year: undefined, timeZone });
  const clock = clockLabel(value, locale, timeZone);
  return locale === "en" ? `${day}, ${clock}` : `${day} à ${clock}`;
}

/** Jour, mois et année en court : « 19 déc. 2026 ». */
function shortDate(date, locale, options) {
  if (!date) return null;
  return new Date(date).toLocaleDateString(languageTag(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  });
}

/**
 * Jour d'un événement, pour une liste. Lu en UTC, comme eventDayLabel.
 *
 * @param {object} [options]  réglages d'Intl ajoutés aux jour, mois et année
 */
export function shortDay(eventDate, locale = "fr", options = {}) {
  return shortDate(eventDate, locale, { ...options, timeZone: "UTC" });
}

/**
 * Jour où une chose a été enregistrée (création, envoi…) : un instant, lu dans
 * le fuseau de l'activité. Le serveur et le navigateur affichent le même.
 */
export function recordedDay(instant, locale = "fr", options = {}) {
  return shortDate(instant, locale, { ...options, timeZone: BUSINESS_TIME_ZONE });
}

/**
 * Le jour d'un événement pour un champ `<input type="date">` : « 2026-12-19 ».
 * Lu en UTC, comme il est enregistré : l'aller-retour par le formulaire ne le
 * change pas, quel que soit le fuseau de la personne.
 */
export function dayInputValue(date) {
  if (!date) return "";
  const value = new Date(date);
  return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
}

/**
 * Jour envoyé par le formulaire, à minuit UTC, ou null s'il est vide ou
 * illisible. L'heure n'en fait pas partie : elle s'écrit dans `Event.time`.
 */
export function parseDay(value) {
  const day = /^\d{4}-\d{2}-\d{2}/.exec(String(value ?? ""))?.[0];
  if (!day) return null;
  const date = new Date(`${day}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Heure écrite seule (« 19:00 », « 19h », « 19 h 30 »), en « HH:MM ». Null
 * pour un texte plus libre (« dès 18 h », « 19 h précises »).
 */
export function exactClock(text) {
  const match = /^(\d{1,2})\s*(?:h|:)\s*(\d{2})?$/i.exec(String(text ?? "").trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
