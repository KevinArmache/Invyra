/**
 * Un champ de formulaire : son nom, le champ, et une précision, reliée au
 * champ par `aria-describedby={`${htmlFor}-hint`}`. Une erreur prend la place
 * de la précision.
 *
 * Sans `htmlFor`, le nom coiffe un groupe (choix, sélecteur) qui porte
 * lui-même son `aria-label`. Sans `label`, le champ se nomme lui-même : dans
 * un tableau, l'en-tête de sa colonne suffit à l'œil.
 */
export default function Field({ label, htmlFor, hint, error, children, className = "" }) {
  const Name = htmlFor ? "label" : "span";
  return (
    <div className={`grid min-w-0 content-start gap-2 ${className}`}>
      {label && (
        <Name htmlFor={htmlFor} className="text-sm leading-tight font-medium text-ink-100">
          {label}
        </Name>
      )}
      {children}
      {(error || hint) && (
        <p
          id={htmlFor && `${htmlFor}-hint`}
          className={`text-xs leading-relaxed text-pretty ${error ? "text-destructive" : "text-ink-400"}`}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}
