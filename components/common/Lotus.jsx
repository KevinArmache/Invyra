import { LOTUS_PATHS, LOTUS_VIEWBOX } from "@/lib/brand/lotus";

/**
 * Le lotus d'Invyra, à plat, dans la couleur du texte qui l'entoure.
 * Décoratif par défaut ; `title` lui donne un nom quand il est seul.
 */
export default function Lotus({ className = "", title, ...props }) {
  return (
    <svg
      viewBox={`0 0 ${LOTUS_VIEWBOX.width} ${LOTUS_VIEWBOX.height}`}
      fill="currentColor"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      {...props}
    >
      {LOTUS_PATHS.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
