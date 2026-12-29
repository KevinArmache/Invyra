"use client";

import { useRef, useState } from "react";
import { MapPin, Route } from "lucide-react";

import ItineraryMap from "@/components/itinerary/ItineraryMap";
import { Button } from "@/components/ui/button";
import {
  appleMapsLink,
  fullRouteLink,
  googleMapsLink,
  hasCoords,
  wazeLink,
} from "@/lib/itinerary";
import { useTranslation } from "@/lib/i18n/Context";
import { timeLabel } from "@/lib/invitation/dates";

const APPS = [
  { key: "google", link: googleMapsLink },
  { key: "waze", link: wazeLink },
  { key: "apple", link: appleMapsLink },
];

function scrollBehavior() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

/**
 * Itinéraire vu par un invité : la carte des étapes (si l'hôte les a placées)
 * et, pour chaque étape, de quoi lancer sa navigation dans Google Maps, Waze
 * ou Plans. Toucher un repère met son étape en avant dans la liste.
 */
export default function DirectionsView({ stops }) {
  const { t, locale } = useTranslation();
  const d = (key) => t(`invite.directions.${key}`);
  const [activeId, setActiveId] = useState(stops[0].id);
  const [focus, setFocus] = useState(null);
  const mapRef = useRef(null);
  const items = useRef(new Map());

  const showMap = stops.some(hasCoords);
  const route = fullRouteLink(stops);

  function selectFromMap(id) {
    setActiveId(id);
    items.current.get(id)?.scrollIntoView({ behavior: scrollBehavior(), block: "nearest" });
  }

  function showOnMap(stop) {
    setActiveId(stop.id);
    setFocus({ lat: stop.lat, lng: stop.lng });
    mapRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "nearest" });
  }

  return (
    <div
      className={`mt-7 sm:mt-10 ${
        showMap
          ? "grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start lg:gap-12"
          : "max-w-2xl"
      }`}
    >
      {showMap && (
        <div ref={mapRef} className="scroll-mt-6 lg:sticky lg:top-6">
          <ItineraryMap
            className="h-72 sm:h-96 lg:h-[min(40rem,calc(100dvh-3rem))]"
            stops={stops}
            activeId={activeId}
            onSelect={selectFromMap}
            focus={focus}
            label={d("map_label")}
          />
        </div>
      )}

      <div>
        {route && (
          <div className="mb-8">
            <Button asChild size="lg" className="w-full">
              <a href={route} target="_blank" rel="noopener noreferrer">
                <Route aria-hidden="true" />
                {d("full_route")}
              </a>
            </Button>
            <p className="mt-2.5 text-sm leading-relaxed text-pretty text-ink-300">
              {d("full_route_hint")}
            </p>
          </div>
        )}

        <ol>
          {stops.map((stop, index) => (
            <Stop
              key={stop.id}
              stop={stop}
              number={stops.length > 1 ? index + 1 : null}
              active={showMap && stops.length > 1 && stop.id === activeId}
              onShow={showMap && hasCoords(stop) ? () => showOnMap(stop) : null}
              ref={(element) => {
                if (element) items.current.set(stop.id, element);
                else items.current.delete(stop.id);
              }}
              d={d}
              locale={locale}
            />
          ))}
        </ol>
      </div>
    </div>
  );
}

/**
 * Une étape. Son numéro est celui du repère sur la carte ; une seule étape n'en
 * a pas besoin.
 */
function Stop({ stop, number, active, onShow, ref, d, locale }) {
  // Une étape seulement placée sur la carte n'a pas de nom.
  const heading =
    stop.title || stop.place || stop.address || d("step").replace("{n}", String(number ?? 1));

  return (
    <li
      ref={ref}
      className={`scroll-mt-6 border-t py-6 transition-colors duration-200 last:border-b ${
        active ? "border-metal" : "border-ink-700"
      }`}
    >
      <div className="flex gap-5">
        {number && (
          <span
            className={`numeral w-8 shrink-0 text-5xl transition-colors duration-200 ${
              active ? "text-flame" : "text-ink-400"
            }`}
          >
            {number}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug wrap-break-word text-ink-50">{heading}</h2>
          {stop.time && (
            <p data-numeric className="mt-1 text-ink-100">
              {timeLabel(stop.time, locale)}
            </p>
          )}
          {stop.title && stop.place && (
            <p className="mt-1 wrap-break-word text-ink-100">{stop.place}</p>
          )}
          {stop.address && stop.address !== heading && (
            <p className="mt-1 text-sm leading-relaxed wrap-break-word text-ink-300">
              {stop.address}
            </p>
          )}

          <ul className="mt-4 flex flex-wrap gap-2">
            {APPS.map(({ key, link }) => (
              <li key={key} className="max-sm:flex-1">
                <Button asChild variant="outline" className="h-11 w-full max-sm:px-3">
                  <a
                    href={link(stop)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={d("open_with")
                      .replace("{place}", heading)
                      .replace("{app}", d(key))}
                  >
                    {d(key)}
                  </a>
                </Button>
              </li>
            ))}
          </ul>
          {onShow && (
            <button
              type="button"
              onClick={onShow}
              className="link mt-4 inline-flex cursor-pointer items-center gap-1.5 text-sm"
            >
              <MapPin className="size-4" aria-hidden="true" />
              {d("show_on_map")}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
