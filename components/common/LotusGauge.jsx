import Lotus from "@/components/common/Lotus";

/**
 * Le lotus en jauge : la part allumée monte depuis le pied. Pour les listes,
 * où un point par invité serait trop petit.
 *
 * @param {number} props.value    par exemple les présents
 * @param {number} props.total    par exemple les invités
 * @param {string} [props.label]  ce que mesure la jauge ; à omettre si le
 *   texte voisin le dit déjà
 */
export default function LotusGauge({ value, total, label, className = "w-14" }) {
  const ratio = total > 0 ? Math.min(1, Math.max(0, value / total)) : 0;

  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={`relative inline-block shrink-0 ${className}`}
    >
      <Lotus className="block w-full text-ink-700" />
      {ratio > 0 && (
        <Lotus
          className="absolute inset-0 w-full text-flame"
          style={{ clipPath: `inset(${Math.round((1 - ratio) * 100)}% 0 0 0)` }}
        />
      )}
    </span>
  );
}
