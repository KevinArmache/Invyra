import { RsvpBar, RsvpFigures } from "@/components/common/Rsvp";
import { StatCard, StatGrid } from "@/components/shell/primitives";
import { guestCounts, percent } from "@/lib/events/summary";

/**
 * Tous les événements réunis : ouvertures, réponses et leur répartition. Le
 * détail par événement est dans la liste, en vue tableau.
 */
export default function Figures({ events, t }) {
  const counts = guestCounts(events);
  const answered = counts.confirmed + counts.maybe + counts.declined;
  const unit = t("common.percent").replace("{n}", "");
  const outOf = (part) =>
    t("dashboard.figures.out_of")
      .replace("{count}", String(part))
      .replace("{total}", String(counts.total));

  return (
    <section aria-labelledby="figures" className="mt-16">
      <h2 id="figures" className="display-4 text-ink-50">
        {t("dashboard.figures.title")}
      </h2>

      <StatGrid className="mt-6">
        <StatCard label={t("dashboard.figures.events")} value={events.length} />
        <StatCard label={t("dashboard.figures.guests")} value={counts.total} />
        <StatCard
          label={t("dashboard.figures.opened")}
          value={percent(counts.viewed, counts.total)}
          suffix={unit}
          hint={outOf(counts.viewed)}
        />
        <StatCard
          label={t("dashboard.figures.answered")}
          value={percent(answered, counts.total)}
          suffix={unit}
          hint={outOf(answered)}
        />
      </StatGrid>

      <h3 className="mt-10 mb-4 text-base text-ink-50">{t("dashboard.figures.answers")}</h3>
      <RsvpBar counts={counts} t={t} />
      <RsvpFigures counts={counts} t={t} className="mt-6" />
    </section>
  );
}
