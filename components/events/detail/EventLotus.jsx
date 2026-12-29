"use client";

import { useMemo, useRef, useState } from "react";

import GuestLotus, { MAX_LIGHTS } from "@/components/common/GuestLotus";
import { RsvpMark, rsvpSummary } from "@/components/common/Rsvp";
import { LOTUS_VIEWBOX, lotusPoints } from "@/lib/brand/lotus";
import { ANSWERS, answerOf } from "@/lib/guests/answers";
import { useTranslation } from "@/lib/i18n/Context";

/** Marge du dessin et distance à laquelle un point répond au pointeur. */
const MARGIN = 3;
const REACH = 4;

/**
 * Le lotus de l'événement, où chaque point est quelqu'un : en le survolant ou
 * en le touchant, on lit son nom. Au-delà de MAX_LIGHTS invités, un point en
 * vaut plusieurs et ne porte plus de nom. La liste complète est dans l'onglet
 * Invités.
 */
export default function EventLotus({ guests, counts, className = "" }) {
  const { t } = useTranslation();
  const frame = useRef(null);
  const [active, setActive] = useState(null);

  const named = guests.length <= MAX_LIGHTS;
  const lights = useMemo(() => {
    if (!named) return [];
    const points = lotusPoints(guests.length);
    return guests
      .map((guest) => ({ name: guest.name, answer: answerOf(guest) }))
      // Même ordre que GuestLotus : du pied vers les pointes.
      .sort((a, b) => ANSWERS.indexOf(a.answer) - ANSWERS.indexOf(b.answer))
      .map((guest, index) => ({ ...guest, x: points[index][0], y: points[index][1] }));
  }, [guests, named]);

  function handlePointer(event) {
    if (!named) return;
    const box = frame.current.getBoundingClientRect();
    const width = LOTUS_VIEWBOX.width + MARGIN * 2;
    const x = ((event.clientX - box.left) / box.width) * width - MARGIN;
    const y = ((event.clientY - box.top) / box.width) * width - MARGIN;
    let nearest = null;
    let distance = REACH;
    for (const light of lights) {
      const d = Math.hypot(light.x - x, light.y - y);
      if (d < distance) {
        nearest = light;
        distance = d;
      }
    }
    setActive(nearest);
  }

  return (
    <div
      ref={frame}
      className={`relative ${className}`}
      onPointerMove={handlePointer}
      onPointerDown={handlePointer}
      onPointerLeave={() => setActive(null)}
    >
      <GuestLotus
        counts={counts}
        total={counts.total}
        label={rsvpSummary(counts, t)}
        className="block w-full"
      />
      {active && (
        <span
          aria-hidden="true"
          className="paper pointer-events-none absolute z-10 flex -translate-x-1/2 -translate-y-[calc(100%+0.75rem)] items-center gap-2 rounded-sm px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shadow-elevation-2"
          style={{
            left: `${((active.x + MARGIN) / (LOTUS_VIEWBOX.width + MARGIN * 2)) * 100}%`,
            top: `${((active.y + MARGIN) / (LOTUS_VIEWBOX.height + MARGIN * 2)) * 100}%`,
          }}
        >
          <RsvpMark answer={active.answer} />
          {active.name}
        </span>
      )}
    </div>
  );
}
