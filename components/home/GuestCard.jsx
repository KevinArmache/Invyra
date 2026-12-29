import Lotus from "@/components/common/Lotus";

/**
 * Le carton glissé dans l'enveloppe : filets aux coins rentrants, lotus,
 * prénom. Même dessin que dans la salle en 3D (stage/ink.js) : l'un prend la
 * place de l'autre sans que l'on voie la relève.
 */
export default function GuestCard({ name, className = "inset-0" }) {
  return (
    <div className={`paper @container absolute grid place-items-center ${className}`}>
      <span className="absolute inset-[5cqw] rounded-[7cqw] border border-metal [corner-shape:scoop]" />
      <span className="absolute inset-[7.4cqw] rounded-[7cqw] border-[0.5px] border-metal/60 [corner-shape:scoop]" />
      <span className="flex flex-col items-center">
        <Lotus className="w-[36cqw] text-metal" />
        <span className="script mt-[13cqw] max-w-[78cqw] text-center text-[clamp(1.5rem,20cqw,6rem)] leading-none text-ink-50">
          {name}
        </span>
      </span>
    </div>
  );
}
