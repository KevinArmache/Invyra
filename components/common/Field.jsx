/**
 * Un champ de formulaire : son nom, le champ, et une précision, reliée au
 * champ par `aria-describedby={`${htmlFor}-hint`}`.
 *
 * Sans `htmlFor`, le nom coiffe un groupe (choix, sélecteur) qui porte
 * lui-même son `aria-label`.
 */
export default function Field({ label, htmlFor, hint, children, className = "" }) {
  const Name = htmlFor ? "label" : "span";
  return (
    <div className={`grid min-w-0 content-start gap-2 ${className}`}>
      <Name htmlFor={htmlFor} className="text-sm leading-tight font-medium text-ink-100">
        {label}
      </Name>
      {children}
      {hint && (
        <p
          id={htmlFor && `${htmlFor}-hint`}
          className="text-xs leading-relaxed text-pretty text-ink-400"
        >
          {hint}
        </p>
      )}
    </div>
  );
}
