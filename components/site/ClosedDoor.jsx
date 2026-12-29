import BrandMark from "@/components/common/BrandMark";
import Backdrop from "@/components/site/Backdrop";

/**
 * Rien derrière cette adresse, ou pas encore : la porte de la salle, fermée.
 * Pour une page inconnue, un lien secret qui ne marche plus, une invitation qui
 * se prépare.
 *
 * @param {React.ReactNode} [props.header]    la marque seule par défaut : un
 *   invité n'a que faire du menu du site
 * @param {React.ReactNode} [props.children]  ce que la personne peut faire
 */
export default function ClosedDoor({ title, text, header, children }) {
  return (
    <>
      {header ?? (
        <div className="absolute inset-x-0 top-0 z-10 flex h-16 items-center px-5 sm:px-8 lg:px-14">
          <BrandMark href="/" size="sm" />
        </div>
      )}
      <main id="main" className="relative isolate min-h-svh overflow-clip">
        <div aria-hidden="true" className="absolute inset-0 -z-10">
          {/* Sans priorité : Next glisse la 404 dans chaque page du site, qui
              téléchargerait alors cette photo pour rien. */}
          <Backdrop scene="door" />
          <div className="veil absolute inset-0" />
          {/* L'applique de gauche tombe derrière le texte : elle reste dans l'ombre. */}
          <div className="absolute inset-0 bg-linear-to-r from-ink-900/85 from-38% to-transparent to-50% upright:hidden" />
        </div>
        <div className="mx-auto flex min-h-svh max-w-[100rem] flex-col px-5 pt-24 pb-10 sm:px-8 lg:px-14 wide:justify-center">
          {/* En largeur, le titre passe à la ligne avant la porte. */}
          <h1 className="display-scene max-w-[9em] text-ink-50 wide:max-w-[6em]">{title}</h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-pretty text-ink-100 sm:text-lg wide:max-w-sm">
            {text}
          </p>
          {children && <div className="mt-8 upright:mt-auto">{children}</div>}
        </div>
      </main>
    </>
  );
}
