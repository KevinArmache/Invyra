/**
 * Le haut d'une page publique : son titre, et la salle photographiée à côté
 * (public/home, voir design/3d/README.md). Sur téléphone, la photo passe
 * au-dessus du titre.
 *
 * @param {string} props.scene     image de la salle
 * @param {string} [props.focus]   point de l'image à garder (object-position)
 * @param {React.ReactNode} [props.children]  sous le texte
 */
export default function PageBand({ scene, focus = "80% 60%", title, text, children }) {
  return (
    <div className="relative isolate overflow-clip">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-72 [mask-image:linear-gradient(black_40%,transparent)] lg:left-[34%] lg:h-full lg:[mask-image:linear-gradient(to_right,transparent,black_46%),linear-gradient(black_58%,transparent)] lg:[mask-composite:intersect]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- déjà à la bonne taille, 20 à 40 Ko */}
        <img
          src={`/home/${scene}-wide.webp`}
          alt=""
          decoding="async"
          fetchPriority="high"
          className="size-full object-cover"
          style={{ objectPosition: focus }}
        />
      </div>
      <div className="mx-auto flex max-w-[100rem] flex-col justify-center px-5 pt-52 pb-10 sm:px-8 lg:min-h-[33rem] lg:px-14 lg:pt-32 lg:pb-14">
        <div className="max-w-[37rem]">
          <h1 id="page-title" className="display-2 text-ink-50">
            {title}
          </h1>
          <p className="mt-5 max-w-[33rem] text-base leading-relaxed text-pretty text-ink-100 sm:text-lg lg:mt-6">
            {text}
          </p>
          {children}
        </div>
      </div>
    </div>
  );
}
