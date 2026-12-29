"use client";

import { Minus, Plus } from "lucide-react";

/**
 * Un nombre de personnes, réglé au pouce : deux grandes touches et le nombre
 * au milieu, annoncé à chaque changement.
 *
 * @param {string} props.label      ce que l'on compte
 * @param {string} props.lessLabel  libellé de la touche « moins »
 * @param {string} props.moreLabel  libellé de la touche « plus »
 */
export default function SeatStepper({
  value,
  min = 1,
  max,
  onChange,
  label,
  lessLabel,
  moreLabel,
  disabled = false,
  className = "",
}) {
  const key =
    "flex size-12 shrink-0 cursor-pointer items-center justify-center text-ink-50 transition-colors hover:text-flame disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-ink-50";

  return (
    <div
      role="group"
      aria-label={label}
      className={`inline-flex items-center rounded-md border border-input ${className}`}
    >
      <button
        type="button"
        aria-label={lessLabel}
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className={key}
      >
        <Minus className="size-4.5" aria-hidden="true" />
      </button>
      <output data-numeric className="numeral min-w-12 text-center text-4xl text-ink-50">
        {value}
      </output>
      <button
        type="button"
        aria-label={moreLabel}
        disabled={disabled || (max != null && value >= max)}
        onClick={() => onChange(max == null ? value + 1 : Math.min(max, value + 1))}
        className={key}
      >
        <Plus className="size-4.5" aria-hidden="true" />
      </button>
    </div>
  );
}
