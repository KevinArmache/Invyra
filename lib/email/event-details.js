import { eventDayLabel, timeLabel } from "@/lib/invitation/dates";
import { escapeHtml, safeUrl } from "@/lib/invitation/html";
import { stopLabel } from "@/lib/itinerary";
import { link, note } from "@/lib/email/layout";

/**
 * Quand et où : les informations de l'événement communes à l'e-mail
 * d'invitation et à celui du billet, en texte brut et en HTML.
 */

const DAY = 86_400_000;

/** Étapes listées au plus dans un e-mail ; la page d'itinéraire a le reste. */
const MAX_STOPS = 5;

function mapsLink(place) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
}

/** Une étape en texte brut : « - 14 h : Cérémonie, Mairie de la Gombe ». */
function stopLine({ time, what, where }) {
  return `- ${[time, [what, where].filter(Boolean).join(", ")].filter(Boolean).join(" : ")}`;
}

/**
 * @param {object} event
 * @param {Date|string} [event.eventDate]
 * @param {string} [event.eventTime]      heure saisie (« 18:30 », « dès 18 h »)
 * @param {string} [event.eventLocation]
 * @param {object[]} [event.stops]        étapes de l'itinéraire (lib/itinerary.js)
 * @param {string} [event.directionsLink] page d'itinéraire de l'invité
 * @returns {{
 *   place: string,    le lieu, avec son adresse quand il n'y a qu'une étape
 *   lines: string[],  jour, lieu ou programme, itinéraire, en texte brut
 *   entries: Array<[string, string]>  les mêmes, pour `facts` (lib/email/layout.js)
 * }}
 */
export function eventDetails({ eventDate, eventTime, eventLocation, stops, directionsLink }) {
  const e = escapeHtml;
  const list = Array.isArray(stops) ? stops : [];
  const when = [eventDayLabel(eventDate), timeLabel(eventTime)].filter(Boolean).join(", ");
  const place =
    list.length === 1 ? stopLabel(list[0]) : String(eventLocation ?? "").trim();
  const maps = safeUrl(directionsLink) || (place ? mapsLink(place) : "");
  const program =
    list.length > 1
      ? list.slice(0, MAX_STOPS).map((stop) => ({
          time: timeLabel(stop.time),
          what: stop.title,
          where: stop.place || stop.address,
        }))
      : [];

  const lines = [when && `Quand : ${when}`];
  const entries = [when && ["Quand", e(when)]];
  if (program.length > 0) {
    lines.push(`Programme :\n${program.map(stopLine).join("\n")}`);
    // Le programme se lit comme un horaire : l'heure tient lieu de libellé.
    entries.push(
      ...program.map(({ time, what, where }) => [
        e(time),
        [what && e(what), where && note(e(where))].filter(Boolean).join("<br>"),
      ]),
      maps && ["Trajet", link(maps, "Voir l'itinéraire")],
    );
  } else if (place) {
    lines.push(`Où : ${place}`);
    entries.push(["Où", `${e(place)}<br>${link(maps, "Voir l'itinéraire")}`]);
  }
  if (maps) lines.push(`Itinéraire : ${maps}`);

  return { place, lines: lines.filter(Boolean), entries: entries.filter(Boolean) };
}

/** Événement d'une journée dans Google Agenda, avec le lien de l'invitation. */
export function calendarLink({ title, eventDate, place, inviteLink }) {
  const date = eventDate ? new Date(eventDate) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  const day = (value) => value.toISOString().slice(0, 10).replace(/-/g, "");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${day(date)}/${day(new Date(date.getTime() + DAY))}`,
    details: `Votre invitation : ${inviteLink}`,
  });
  if (place) params.set("location", place);
  return `https://calendar.google.com/calendar/render?${params}`;
}
