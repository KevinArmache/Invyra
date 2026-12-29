import { Path, Svg } from "@react-pdf/renderer";

import { LOTUS_PATHS, LOTUS_VIEWBOX } from "@/lib/brand/lotus";

/** Le lotus d'Invyra dans un PDF, en vectoriel. */
export default function Lotus({ width, color, style }) {
  const height = (width * LOTUS_VIEWBOX.height) / LOTUS_VIEWBOX.width;
  return (
    <Svg
      viewBox={`0 0 ${LOTUS_VIEWBOX.width} ${LOTUS_VIEWBOX.height}`}
      style={{ width, height, ...style }}
    >
      {LOTUS_PATHS.map((d) => (
        <Path key={d} d={d} fill={color} />
      ))}
    </Svg>
  );
}
