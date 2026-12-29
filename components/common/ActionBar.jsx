/**
 * Boutons d'un long formulaire : sous lui et sur toute la largeur sur
 * téléphone, toujours à portée au bas de la fenêtre sur ordinateur.
 */
export default function ActionBar({ children }) {
  return (
    <div className="mt-10 flex flex-wrap items-center justify-end gap-2.5 border-t border-ink-700 bg-ink-900 pt-5 max-sm:*:grow lg:sticky lg:bottom-0 lg:z-30 lg:py-4">
      {children}
    </div>
  );
}
