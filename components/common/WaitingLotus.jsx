import Lotus from "@/components/common/Lotus";

/**
 * Attente d'une page entière : le lotus, comme une braise.
 *
 * @param {string} props.label  ce qu'on attend, lu à voix haute
 */
export default function WaitingLotus({ label, className = "", style }) {
  return (
    <div className={`flex items-center justify-center ${className}`} style={style}>
      <Lotus className="w-16 animate-[ember_1.8s_ease-in-out_infinite]" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
