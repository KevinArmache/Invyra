/**
 * Une partie d'un formulaire ou d'une page de réglages : ce qu'elle décrit à
 * gauche, ses champs à droite.
 */
export default function FormSection({ title, hint, id, children }) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-x-14 gap-y-6 border-t border-ink-700 py-9 first:border-t-0 first:pt-0 last:pb-0 lg:grid-cols-[14rem_minmax(0,1fr)]"
    >
      <div>
        <h2 id={id} className="text-lg text-ink-50">
          {title}
        </h2>
        {hint && <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-400">{hint}</p>}
      </div>
      <div className="grid min-w-0 content-start gap-6">{children}</div>
    </section>
  );
}
