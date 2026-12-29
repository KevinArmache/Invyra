import { ENVELOPE_NAME } from "@/lib/home/envelope-name";

/**
 * Un prénom écrit à la plume, à sa place sur la photo de l'enveloppe
 * (public/home/envelope-*.webp). Se pose sur l'image et la recadre comme elle :
 * les deux remplissent le même cadre, centrées.
 *
 * @param {"wide"|"upright"} props.frame  cadrage de la photo
 */
export default function WrittenName({ name, frame = "wide", className = "" }) {
  const { viewBox, matrix } = ENVELOPE_NAME[frame];
  return (
    <svg
      viewBox={viewBox.join(" ")}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`absolute inset-0 size-full ${className}`}
    >
      {/* Même tracé que la plume de la scène en 3D : 200 unités de corps,
          réduites pour un prénom long (components/home/stage/ink.js). */}
      <text
        transform={`matrix(${matrix.join(" ")})`}
        x="512"
        y="198"
        textAnchor="middle"
        fontSize={200 * Math.min(1, 12.5 / name.length)}
        fill="#231610"
        className="script"
      >
        {name}
      </text>
    </svg>
  );
}
