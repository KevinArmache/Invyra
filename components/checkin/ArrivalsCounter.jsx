import { useTranslation } from "@/lib/i18n/Context";
import { eventMoment } from "@/lib/invitation/dates";

/**
 * L'événement et combien de personnes sont entrées, toujours en vue. Le filet
 * se remplit à mesure que la salle s'éclaire.
 *
 * @param {string|false} [props.warning]  le lien ne marche plus : à lire où que
 *   l'on soit dans la page
 */
export default function ArrivalsCounter({ event, summary, warning }) {
  const { t, locale } = useTranslation();
  const { arrivedPeople, expectedPeople } = summary;
  const share = expectedPeople ? Math.min(1, arrivedPeople / expectedPeople) : 0;
  const when = eventMoment(event, locale);

  return (
    <header className="sticky top-0 z-20 bg-ink-950">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-5 px-5 pt-3 pb-3 sm:px-0">
        <div className="min-w-0">
          <h1 className="truncate font-sans text-lg leading-snug font-semibold tracking-normal text-ink-50">
            {event.title}
          </h1>
          {when && <p className="truncate text-sm text-ink-400">{when}</p>}
        </div>
        <p aria-live="polite" className="shrink-0 text-right">
          <span className="numeral text-[2.75rem] text-flame">{arrivedPeople}</span>
          <span className="numeral text-2xl text-ink-300"> / {expectedPeople}</span>
          <span className="mt-1 block text-xs text-ink-300">{t("checkin.people_label")}</span>
        </p>
      </div>
      <div aria-hidden="true" className="h-0.5 bg-ink-700">
        <div
          className="h-full origin-left bg-flame transition-transform duration-500 ease-(--ease-out)"
          style={{ transform: `scaleX(${share})` }}
        />
      </div>
      {warning && (
        <p role="alert" className="bg-caution px-5 py-3 text-center font-medium text-pretty text-primary-foreground">
          {warning}
        </p>
      )}
    </header>
  );
}
