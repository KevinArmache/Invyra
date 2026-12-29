import Still from "@/components/home/Still";
import { LENGTHS, OLD_ANCHORS } from "@/lib/home/story";

/**
 * Une scène de la page d'accueil. En récit, elle dure plusieurs écrans et son
 * contenu reste en place pendant que la salle bouge ; en images fixes, c'est
 * une section ordinaire sur la photo de la même scène.
 *
 * En récit, `@container scene` mesure la place laissée au contenu. Elle ne
 * change pas quand les barres du navigateur se rangent.
 *
 * Son titre porte l'identifiant `<id>-title`.
 *
 * @param {string} [props.className]  disposition du contenu
 */
export default function Scene({ id, className = "", children }) {
  const length = LENGTHS[id];
  const pinned = length
    ? "story:sticky story:top-0 story:h-svh story:min-h-0 story:overflow-clip story:[container:scene/size]"
    : "";

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      style={length ? { "--length": length } : undefined}
      className={`relative -scroll-mt-24 ${length ? "story:h-[calc(var(--length)*1svh)]" : ""}`}
    >
      {OLD_ANCHORS[id]?.map((anchor) => (
        <span key={anchor} id={anchor} className="absolute top-0" />
      ))}
      <Still scene={id} />
      <div
        data-frame={length ? "" : undefined}
        className={`relative z-10 mx-auto flex min-h-svh w-full max-w-[100rem] flex-col px-5 pt-24 pb-10 sm:px-8 lg:px-14 ${pinned} ${className}`}
      >
        {children}
      </div>
    </section>
  );
}

/**
 * Titre et texte d'une scène, écrits de la même façon partout.
 *
 * @param {string} [props.leaves]  sur un écran debout, moments entre lesquels
 *   le texte, une fois lu, s'efface devant la salle (stage/story.js)
 */
export function SceneText({ id, title, children, leaves, className = "" }) {
  return (
    <div className={`max-w-[33rem] ${className}`}>
      <h2 id={`${id}-title`} className="display-scene text-ink-50">
        {title}
      </h2>
      <p
        data-upright-out={leaves}
        className="mt-5 text-base leading-relaxed text-pretty text-ink-100 sm:text-lg lg:mt-6"
      >
        {children}
      </p>
    </div>
  );
}
