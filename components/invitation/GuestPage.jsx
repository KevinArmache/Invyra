import BrandMark from "@/components/common/BrandMark";
import GuestNav from "@/components/invitation/GuestNav";

/** Ce qu'il faut voir de chaque photo : le lotus au-dessus de la porte, la table. */
const FOCUS = { arrival: "object-top", memories: "object-center" };

/**
 * Cadre des pages que l'invité ouvre depuis son invitation : le titre, un coin
 * de la salle, et ses autres pages à portée de pouce.
 *
 * @param {object} props.space    ce qu'il peut ouvrir (lib/invitation/guest-space.js)
 * @param {"ticket"|"directions"|"memories"} props.current
 * @param {"arrival"|"memories"} props.scene  photo de la salle (public/home)
 * @param {React.ReactNode} [props.text]  sous le titre
 */
export default function GuestPage({ token, space, current, scene, title, text, t, children }) {
  return (
    <div className="relative isolate min-h-dvh overflow-clip">
      <RoomCorner scene={scene} />

      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <BrandMark href="/" size="sm" />
        <GuestNav token={token} space={space} current={current} t={t} />
      </header>

      <main
        id="main"
        className="mx-auto max-w-6xl px-5 pt-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-8 sm:pt-12 sm:pb-20"
      >
        <h1 className="display-3 max-w-[16em] wrap-break-word text-ink-50">{title}</h1>
        {text && (
          <div className="mt-3 max-w-xl leading-relaxed text-pretty text-ink-100 sm:mt-4 sm:text-lg">
            {text}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

/**
 * La salle, à côté du titre, là où il n'y a rien à lire : ses bords se fondent
 * dans la nuit avant le menu et avant le contenu. Pas sur téléphone, où le
 * titre prend toute la largeur : la photo n'y est même pas téléchargée.
 */
function RoomCorner({ scene }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-x-0 top-12 -z-10 mx-auto flex max-w-[100rem] justify-end max-md:hidden"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- déjà à la bonne taille, 20 à 60 Ko */}
      <img
        src={`/home/${scene}-wide.webp`}
        alt=""
        width={1600}
        height={1000}
        loading="lazy"
        decoding="async"
        className={`h-68 w-[52%] max-w-[46rem] object-cover ${FOCUS[scene]} [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_45%,black_80%,transparent),linear-gradient(transparent,black_28%,black_52%,transparent)]`}
      />
    </div>
  );
}
