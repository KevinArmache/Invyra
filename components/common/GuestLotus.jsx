import { LOTUS_PATHS, LOTUS_VIEWBOX, lotusPoints } from "@/lib/brand/lotus";

/** Au-delà, un point vaut plusieurs invités : la fleur resterait illisible. */
export const MAX_LIGHTS = 210;

/** Longueur totale des pétales, pour espacer les points selon leur nombre. */
const PETALS = 500;

/**
 * Combien de points pour chaque réponse, et combien d'invités par point.
 * L'arrondi ne fait jamais disparaître une réponse présente.
 */
function share(counts, total) {
  const lights = Math.min(total, MAX_LIGHTS);
  const ratio = total > 0 ? lights / total : 0;
  let left = lights;
  const take = (count) => {
    const wanted = count > 0 ? Math.max(1, Math.round(count * ratio)) : 0;
    const given = Math.min(left, wanted);
    left -= given;
    return given;
  };
  const confirmed = take(counts.confirmed);
  const maybe = take(counts.maybe);
  const declined = take(counts.declined);
  return { lights, confirmed, maybe, declined, waiting: left };
}

/** Invités représentés par un point (1 le plus souvent). */
export function guestsPerLight(total) {
  return Math.max(1, Math.round(total / Math.min(total || 1, MAX_LIGHTS)));
}

/**
 * Le lotus d'un événement : un point par invité, allumé s'il vient. Il éclôt
 * du pied vers les pointes à mesure que les réponses arrivent.
 *
 *   plein et lumineux   présent
 *   anneau clair        peut-être
 *   point éteint        pas encore de réponse
 *   anneau pâle         absent : sa place est libre
 *
 * Les formes diffèrent autant que les couleurs. Le lotus donne l'allure de la
 * salle, pas les nombres : ils sont toujours écrits à côté.
 *
 * @param {{ confirmed: number, maybe: number, declined: number }} props.counts
 * @param {number} props.total   invités
 * @param {string} props.label   résumé pour les lecteurs d'écran
 */
export default function GuestLotus({ counts, total, label, className = "" }) {
  const { lights, confirmed, maybe, waiting } = share(counts, total);
  const points = lotusPoints(lights);
  const radius = Math.min(1.5, Math.max(0.72, (PETALS / Math.max(lights, 1)) * 0.27));

  // Du pied vers les pointes : présents, peut-être, en attente, absents.
  const steps = [confirmed, confirmed + maybe, confirmed + maybe + waiting];

  return (
    <svg
      viewBox={`-3 -3 ${LOTUS_VIEWBOX.width + 6} ${LOTUS_VIEWBOX.height + 6}`}
      role="img"
      aria-label={label}
      className={className}
    >
      <g fill="var(--ink-800)" opacity="0.7">
        {LOTUS_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {points.map(([x, y], index) => {
        if (index < steps[0]) {
          return (
            <g key={index} className="animate-light-up" style={{ "--i": Math.min(index, 90) }}>
              <circle cx={x} cy={y} r={radius * 2.1} fill="var(--flame)" opacity="0.2" />
              <circle cx={x} cy={y} r={radius} fill="var(--flame)" />
            </g>
          );
        }
        if (index < steps[1]) {
          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r={radius * 0.95}
              fill="none"
              stroke="var(--flame)"
              strokeWidth="0.42"
            />
          );
        }
        if (index < steps[2]) {
          return <circle key={index} cx={x} cy={y} r={radius * 0.72} fill="var(--ink-500)" />;
        }
        return (
          <circle
            key={index}
            cx={x}
            cy={y}
            r={radius * 0.75}
            fill="var(--ink-900)"
            stroke="var(--ink-600)"
            strokeWidth="0.35"
          />
        );
      })}
    </svg>
  );
}
