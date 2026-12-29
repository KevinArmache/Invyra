import { percentLabel } from "@/lib/events/summary";

/**
 * Les réponses des invités, montrées partout de la même façon : un présent est
 * allumé, un peut-être l'est à demi, une attente est éteinte, une absence
 * laisse la place libre. La forme du repère change avec sa couleur, et son nom
 * est toujours écrit.
 */
const ANSWERS = [
  {
    key: "confirmed",
    mark: "bg-flame shadow-[0_0_0_3px_color-mix(in_oklab,var(--flame)_22%,transparent)]",
    fill: "var(--flame)",
  },
  { key: "maybe", mark: "border-[1.5px] border-flame", fill: "var(--metal)" },
  { key: "waiting", mark: "bg-ink-500", fill: "var(--ink-500)" },
  { key: "declined", mark: "border border-ink-500", fill: "var(--ink-600)" },
];

/** Le repère d'une réponse, à côté de son nom. */
export function RsvpMark({ answer, className = "" }) {
  const { mark } = ANSWERS.find(({ key }) => key === answer) ?? ANSWERS[2];
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-2 shrink-0 rounded-full ${mark} ${className}`}
    />
  );
}

/** « Présents 84, Peut-être 12… » : le résumé lu à voix haute. */
export function rsvpSummary(counts, t) {
  return ANSWERS.map(({ key }) => `${t(`common.rsvp.${key}`)} ${counts[key]}`).join(", ");
}

/**
 * Les quatre nombres, gravés. Ils servent aussi de légende au lotus et à la
 * barre.
 *
 * @param {{ confirmed, maybe, waiting, declined }} props.counts
 */
export function RsvpFigures({ counts, t, className = "" }) {
  return (
    <dl className={`grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4 ${className}`}>
      {ANSWERS.map(({ key }) => (
        <div key={key} className="flex flex-col-reverse justify-end">
          <dt className="mt-2.5 flex items-center gap-2.5 text-sm text-ink-300">
            <RsvpMark answer={key} className="ml-[3px]" />
            {t(`common.rsvp.${key}`)}
          </dt>
          <dd className="numeral text-5xl text-ink-50">{counts[key]}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Part de chaque réponse dans l'ensemble. Une barre empilée, parce que la
 * question est « quelle fraction a répondu ? ». Chaque part montre sa valeur
 * au survol et au clavier ; les nombres sont écrits dessous de toute façon.
 */
export function RsvpBar({ counts, t, className = "" }) {
  const total = counts.confirmed + counts.maybe + counts.waiting + counts.declined;
  const parts = ANSWERS.filter(({ key }) => counts[key] > 0);
  // Le milieu de chaque part, où son infobulle se place le long de la barre.
  const middles = parts.map(({ key }, index) => {
    const before = parts.slice(0, index).reduce((sum, part) => sum + counts[part.key], 0);
    return ((before + counts[key] / 2) / total) * 100;
  });

  return (
    <div
      role="group"
      aria-label={rsvpSummary(counts, t)}
      className={`relative flex h-6 items-center gap-0.5 ${className}`}
    >
      {parts.length === 0 && <span className="h-2 w-full rounded-full bg-ink-800" />}
      {parts.map(({ key, fill }, index) => {
        const tip = t("common.rsvp.part")
          .replace("{answer}", t(`common.rsvp.${key}`))
          .replace("{n}", String(counts[key]))
          .replace("{share}", percentLabel(counts[key], total, t));
        return (
          <span
            key={key}
            tabIndex={0}
            role="img"
            aria-label={tip}
            data-tip={tip}
            className="chart-tip flex h-full min-w-1.5 items-center"
            style={{ flexGrow: counts[key], flexBasis: 0, "--at": `${middles[index]}%` }}
          >
            <span
              className={`h-2 w-full ${index === 0 ? "rounded-l-full" : ""} ${
                index === parts.length - 1 ? "rounded-r-full" : ""
              }`}
              style={{ background: fill }}
            />
          </span>
        );
      })}
    </div>
  );
}
