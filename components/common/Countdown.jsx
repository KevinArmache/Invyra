"use client";

import { useEffect, useState } from "react";

import { useTranslation } from "@/lib/i18n/Context";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Jours, heures, minutes et secondes restant avant `target`. */
function remaining(target, now) {
  const delta = Math.max(0, new Date(target).getTime() - now);
  return {
    done: delta === 0,
    days: Math.floor(delta / DAY),
    hours: Math.floor((delta % DAY) / HOUR),
    minutes: Math.floor((delta % HOUR) / MINUTE),
    seconds: Math.floor((delta % MINUTE) / SECOND),
  };
}

const pad = (value) => String(value).padStart(2, "0");

/**
 * Compte à rebours vivant jusqu'à un événement.
 *
 * Le premier rendu utilise l'heure du serveur (`now`), pour que le HTML
 * arrive déjà rempli ; l'horloge du navigateur prend le relais au montage.
 * Les deux peuvent différer de quelques secondes : les chiffres sont donc
 * exemptés de l'avertissement d'hydratation.
 *
 * @param {string} props.target  moment visé (AAAA-MM-JJTHH:MM:SS, heure locale)
 * @param {number} props.now     horodatage serveur du premier rendu
 * @param {"full"|"compact"} [props.variant]
 */
export default function Countdown({ target, now, variant = "full", className = "" }) {
  const { t } = useTranslation();
  const [current, setCurrent] = useState(now);

  // L'horloge du navigateur prend la main dès la première seconde.
  useEffect(() => {
    const timer = setInterval(() => setCurrent(Date.now()), SECOND);
    return () => clearInterval(timer);
  }, []);

  const time = remaining(target, current);

  if (time.done) {
    return <p className={`text-sm text-flame ${className}`}>{t("common.countdown.today")}</p>;
  }

  const units = [
    { key: "days", value: time.days },
    { key: "hours", value: pad(time.hours) },
    { key: "minutes", value: pad(time.minutes) },
    { key: "seconds", value: pad(time.seconds) },
  ];

  if (variant === "compact") {
    return (
      <span
        className={`inline-flex items-baseline gap-1 text-sm text-ink-300 ${className}`}
        suppressHydrationWarning
      >
        {units.slice(0, 3).map((unit) => (
          <span key={unit.key} className="whitespace-nowrap">
            <span data-numeric className="text-ink-50" suppressHydrationWarning>
              {unit.value}
            </span>
            {t(`common.countdown.short.${unit.key}`)}
          </span>
        ))}
      </span>
    );
  }

  return (
    <div role="timer" aria-live="off" className={`flex ${className}`}>
      {units.map((unit) => (
        <div
          key={unit.key}
          className="flex-1 border-l border-ink-700 px-3 first:border-l-0 first:pl-0 sm:px-4"
        >
          <p data-numeric className="numeral text-4xl text-ink-50 sm:text-5xl" suppressHydrationWarning>
            {unit.value}
          </p>
          <p className="mt-2 text-xs text-ink-400">{t(`common.countdown.${unit.key}`)}</p>
        </div>
      ))}
    </div>
  );
}
