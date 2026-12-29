import { MathUtils } from "three";

const { clamp, lerp, smoothstep } = MathUtils;

/**
 * Le lit du fleuve : une ligne faite de tronçons (longueur, virage en
 * radians), et ce qu'on y rencontre. Le nombre de pontons vient de la page.
 */
export function createRiver(stops) {
  const NAMES_AT = 40;
  const SAIL_AT = 66;
  const FIRST_DOCK = 100;
  const GAP = 27;
  const docks = Array.from({ length: stops }, (_, i) => ({ s: FIRST_DOCK + i * GAP, side: i % 2 ? -1 : 1, kind: (i % 3) + 1 }));
  const last = stops ? docks[stops - 1].s : SAIL_AT + 10;
  const GALLERY_AT = last + 26;
  const PAVILION_AT = GALLERY_AT + 74;
  const end = PAVILION_AT + 90;

  // Tout droit devant les noms et le soleil, puis des méandres.
  const bend = (s) => {
    if (s < 78 || s > PAVILION_AT - 46) return 0;
    const edge = smoothstep(s, 78, 92) * (1 - smoothstep(s, PAVILION_AT - 66, PAVILION_AT - 46));
    return Math.sin(((s - 78) / GAP) * Math.PI) * 0.016 * edge;
  };

  const START = -40;
  const points = [];
  let x = 0;
  let z = -START;
  let heading = 0;
  for (let s = START; s <= end; s += 1) {
    points.push({ x, z, heading });
    heading += bend(s);
    x += Math.sin(heading);
    z -= Math.cos(heading);
  }

  function at(s) {
    const t = clamp(s - START, 0, points.length - 1.001);
    const i = Math.floor(t);
    const f = t - i;
    const a = points[i];
    const b = points[i + 1];
    return { x: lerp(a.x, b.x, f), z: lerp(a.z, b.z, f), heading: lerp(a.heading, b.heading, f) };
  }

  /** Point à `offset` mètres du milieu du fleuve, vers la droite. */
  function place(s, offset) {
    const p = at(s);
    return { x: p.x + Math.cos(p.heading) * offset, z: p.z + Math.sin(p.heading) * offset, heading: p.heading };
  }

  /** Demi-largeur du fleuve. */
  function width(s) {
    const wide = 1 - smoothstep(s, 55, 88);
    const lagoon = smoothstep(s, PAVILION_AT - 42, PAVILION_AT - 14);
    return 7.4 + wide * 3.6 + lagoon * 6.5 + Math.sin(s * 0.21) * 0.6;
  }

  return { START, end, docks, NAMES_AT, SAIL_AT, GALLERY_AT, PAVILION_AT, at, place, width };
}

/**
 * Relie la page au fleuve : quand un bloc est au milieu de l'écran, la pirogue
 * est à l'endroit qui lui correspond. Entre deux blocs, elle avance d'autant.
 */
export function createTrack(river, blocks) {
  let marks = [];

  function measure() {
    const height = window.innerHeight;
    const top = window.scrollY;
    const most = Math.max(document.documentElement.scrollHeight - height, 1);
    const list = [{ y: 0, s: 0 }];
    const add = (y, s) => {
      const before = list[list.length - 1];
      if (y > before.y + 1 && s >= before.s) list.push({ y: Math.min(y, most), s });
    };
    const box = (element) => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top + top, bottom: rect.bottom + top, middle: (rect.top + rect.bottom) / 2 + top - height / 2 };
    };
    if (blocks.names) add(box(blocks.names).bottom - height, river.NAMES_AT - 9);
    if (blocks.sail) add(box(blocks.sail).middle, river.SAIL_AT);
    blocks.stops.forEach((element, i) => {
      // Un peu avant le milieu : le texte est en haut du bloc, le ponton dessous.
      add(box(element).top - height * 0.02, river.docks[i].s - 8.2);
      add(box(element).bottom - height * 0.72, river.docks[i].s - 5.2);
    });
    if (blocks.gallery) {
      add(box(blocks.gallery).top - height * 0.4, river.GALLERY_AT - 12);
      add(box(blocks.gallery).bottom - height * 0.8, river.GALLERY_AT + 16);
    }
    if (blocks.arrival) {
      // Écran étroit : on s'arrête plus loin, pour voir le pavillon entier.
      const back = window.innerWidth < height ? 6 : 0;
      add(box(blocks.arrival).top, river.PAVILION_AT - 25 - back);
      add(box(blocks.arrival).top + height * 1.1, river.PAVILION_AT - 13.5 - back);
      add(most, river.PAVILION_AT - 11.5 - back);
    } else {
      add(most, river.PAVILION_AT - 16);
    }
    marks = list;
  }

  function read() {
    const y = window.scrollY;
    let i = 0;
    while (i < marks.length - 2 && y > marks[i + 1].y) i += 1;
    const a = marks[i];
    const b = marks[i + 1] ?? a;
    if (a === b) return a.s;
    return lerp(a.s, b.s, clamp((y - a.y) / (b.y - a.y), 0, 1));
  }

  measure();
  return { measure, read };
}
