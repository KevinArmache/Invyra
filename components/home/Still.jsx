import EnvelopeName from "@/components/home/EnvelopeName";
import Backdrop from "@/components/site/Backdrop";
import { LOTUS_REST, RESTS, UPRIGHT_HEIGHT } from "@/lib/home/framing";

/**
 * Le rectangle de la photo, selon l'écran : voir lib/home/framing.js. Ses
 * bords se perdent dans la nuit quand elle ne le remplit pas.
 */
const PLACE = {
  // `--rest` de la hauteur qui reste passe au-dessus d'elle.
  any: "absolute top-[calc(var(--rest)*100%)] left-1/2 -translate-x-1/2 translate-y-[calc(var(--rest)*-100%)]",
  upright:
    "upright:[--rest:var(--upright)] upright:h-(--tall) upright:aspect-668/836 upright:mask-[linear-gradient(transparent,black_16%),linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] upright:mask-intersect",
  wide: "wide:[--rest:var(--wide)] wide:aspect-16/10 wide:w-full wide:mask-[linear-gradient(transparent,black_16%)]",
  // Écran plus large que la photo : elle déborde en haut et en bas.
  cover: "[@media(min-aspect-ratio:16/10)]:[--rest:0.5] [@media(min-aspect-ratio:16/10)]:mask-none",
  // Sauf le lotus de la fin, qui se voit toujours en entier.
  whole:
    "[@media(min-aspect-ratio:16/10)]:h-full [@media(min-aspect-ratio:16/10)]:w-auto [@media(min-aspect-ratio:16/10)]:mask-[linear-gradient(to_right,transparent,black_14%,black_86%,transparent)]",
};

/**
 * L'image fixe d'une scène : la salle photographiée au même moment, avec le
 * même cadrage. Elle tient la place de la 3D pendant son chargement, et la
 * remplace en version allégée.
 */
export default function Still({ scene }) {
  const first = scene === "envelope";
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 staged:invisible staged:opacity-0 staged:transition-[opacity,visibility] staged:duration-500 ${
        // Les scènes se fondent l'une dans l'autre par la nuit de la page.
        first
          ? "[mask-image:linear-gradient(black_82%,transparent)]"
          : "[mask-image:linear-gradient(transparent,black_12rem,black_calc(100%-12rem),transparent)]"
      }`}
    >
      <div className="sticky top-0 h-svh max-h-full overflow-hidden">
        <div
          style={{
            "--tall": UPRIGHT_HEIGHT,
            "--upright": RESTS[scene],
            "--wide": scene === "lotus" ? LOTUS_REST : 1,
          }}
          className={`${PLACE.any} ${PLACE.upright} ${PLACE.wide} ${
            scene === "lotus" ? PLACE.whole : PLACE.cover
          }`}
        >
          <Backdrop scene={scene} first={first} />
          {first && <EnvelopeName />}
        </div>
        {scene !== "request" && scene !== "lotus" && (
          <div className={`veil absolute inset-0 ${first ? "opacity-55" : ""}`} />
        )}
      </div>
    </div>
  );
}
