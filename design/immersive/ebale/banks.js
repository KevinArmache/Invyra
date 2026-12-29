import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial,
} from "three";

import { AIR, LAMPS } from "./glsl.js";
import plants from "./plants.json";

// L'image est lue de haut en bas : on retourne les hauteurs une fois pour toutes.
const PLANTS = Object.fromEntries(
  Object.entries(plants).map(([name, { uv: [u0, v0, u1, v1], box }]) => [name, { uv: [u0, 1 - v0, u1, 1 - v1], box }]),
);

/** Hasard reproductible : le paysage est le même à chaque ouverture. */
function dice(seed) {
  let a = seed;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, between: (a0, b0) => a0 + (b0 - a0) * next(), pick: (list) => list[Math.floor(next() * list.length)] };
}

const LAMP_LIGHT = /* glsl */ `
  vec3 lampLight(vec3 world, vec3 left, vec3 leaf) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${LAMPS}; i++) {
      vec3 way = uLamps[i].xyz - world;
      float d2 = dot(way, way);
      float side = dot(way, left) / sqrt(d2 + 0.01);
      float seen = leaf.r * max(side, 0.0) + leaf.b * max(-side, 0.0) + leaf.g * 0.35 + 0.10;
      sum += seen * uLamps[i].w / (d2 + 1.2);
    }
    return uFlame * sum;
  }
`;

export function createBanks(air, river, atlas) {
  const random = dice(41);
  const cards = [];

  function card(s, offset, { span, rise, uv, sway = 0, slope = 0, mirrored = 0, shade = 1, back = 0 }) {
    const spot = river.place(s, offset);
    cards.push({ s: s + back, spot, span, rise, uv, look: [spot.heading, sway, slope, mirrored], shade });
  }

  /** Un pan de lisière, qui descend vers l'eau. */
  function wood(s, side, out) {
    const [u0, v0, u1, v1] = PLANTS.forest.uv;
    const part = 0.5;
    const from = random.next() * (1 - part);
    const turn = random.next() < 0.5;
    const scale = random.between(0.82, 1.22);
    let a = u0 + (u1 - u0) * from;
    let b = u0 + (u1 - u0) * (from + part);
    if (turn) [a, b] = [b, a];
    card(s, side * (river.width(s) + out), {
      span: [-side * 1.0, side * 17 * scale],
      rise: [-0.7, 12.0 * scale],
      uv: [a, v0, b, v1],
      slope: side,
      mirrored: turn === side > 0 ? 1 : 0,
      shade: random.between(0.75, 1.1),
    });
  }

  function plant(name, s, offset, scale, sway, sink = 0.05) {
    const { uv: [u0, v0, u1, v1], box: [left, low, right, high] } = PLANTS[name];
    const mirrored = random.next() < 0.5;
    card(s, offset, {
      span: mirrored ? [-right * scale, -left * scale] : [left * scale, right * scale],
      rise: [low * scale - sink, high * scale - sink],
      uv: mirrored ? [u1, v0, u0, v1] : [u0, v0, u1, v1],
      sway,
      mirrored: mirrored ? 1 : 0,
      shade: random.between(0.85, 1.2),
    });
  }

  // Une place dégagée autour de chaque ponton et devant le pavillon.
  const clear = (s, side) => river.docks.some((dock) => dock.side === side && s > dock.s - 5 && s < dock.s + 4);
  const far = river.PAVILION_AT;

  for (const side of [-1, 1]) {
    for (let s = -8; s < river.end; s += random.between(6.5, 9.5)) wood(s, side, clear(s, side) ? 2.2 : random.between(0.4, 3.4));
    for (let s = -4; s < river.end - 20; s += random.between(4.5, 11)) {
      const name = random.pick(["palm", "palm2", "palm", "borassus", "kapok", "palm2", "banana", "banana"]);
      const out = clear(s, side) ? random.between(4, 7) : random.between(0.4, 4.5) + (name === "kapok" ? 3 : 0);
      const scale = name === "kapok" ? random.between(0.8, 1.05) : random.between(0.72, 1.12);
      plant(name, s, side * (river.width(s) + out), scale, name === "banana" ? 0.05 : 0.014);
    }
    for (let s = -4; s < river.end - 20; s += random.between(1.6, 4.4)) {
      if (clear(s, side)) continue;
      plant("papyrus", s, side * (river.width(s) - random.between(-0.5, 0.7)), random.between(0.65, 1.15), 0.07, 0.1);
    }
    // « Congo ya sika » : les jacinthes d'eau dérivent au milieu du fleuve.
    for (let s = 6; s < far - 24; s += random.between(5, 13)) {
      if (Math.abs(s - river.NAMES_AT) < 9 || Math.abs(s - river.SAIL_AT) < 6 || clear(s, side)) continue;
      const offset = side * random.between(2.1, river.width(s) - 1.6);
      const scale = random.between(0.45, 0.95);
      plant("hyacinth", s, offset, scale, 0.02, 0.0);
      if (random.next() < 0.6) plant("hyacinth", s + 0.5, offset + random.between(-1, 1), scale * 0.8, 0.02, 0.0);
    }
  }

  // Au bout du voyage, la forêt se referme derrière le pavillon.
  for (const [behind, count] of [[13, 7], [17, 8]]) {
    for (let i = 0; i < count; i += 1) {
      const [u0, v0, u1, v1] = PLANTS.forest.uv;
      const from = random.next() * 0.5;
      const middle = (i - (count - 1) / 2) * 9.5 + random.between(-1.5, 1.5);
      const scale = random.between(0.85, 1.15) * (behind > 14 ? 1.2 : 0.95);
      card(far + behind + random.next() * 2, middle, {
        span: [-8.6 * scale, 8.6 * scale],
        rise: [-0.4, 12.2 * scale],
        uv: [u0 + (u1 - u0) * from, v0, u0 + (u1 - u0) * (from + 0.5), v1],
        shade: random.between(0.7, 1),
      });
    }
  }
  for (const [ahead, offset, name, scale] of [[9, -8.6, "palm", 1], [10, 8.4, "palm2", 1.05], [6.5, -11, "banana", 1], [6, 10.6, "banana", 0.9], [12, -4.5, "kapok", 1], [12, 5.5, "borassus", 1]]) {
    plant(name, far + ahead, offset, scale, 0.015);
  }

  // Du plus proche au plus loin : la carte graphique saute ce qui est caché.
  cards.sort((a, b) => a.s - b.s);

  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const fill = (name, size, get) => {
    const data = new Float32Array(cards.length * size);
    cards.forEach((item, i) => data.set(get(item), i * size));
    geometry.setAttribute(name, new InstancedBufferAttribute(data, size));
  };
  fill("iBase", 4, ({ spot, s }) => [spot.x, spot.z, s, 0]);
  fill("iSpan", 4, ({ span, rise }) => [...span, ...rise]);
  fill("iUv", 4, ({ uv }) => uv);
  fill("iLook", 4, ({ look }) => look);
  fill("iShade", 1, ({ shade }) => [shade]);
  geometry.instanceCount = cards.length;

  const range = { value: [0, 0] };
  const leaves = new ShaderMaterial({
    side: DoubleSide,
    alphaToCoverage: true,
    uniforms: { ...air, uAtlas: { value: atlas }, uRange: range },
    vertexShader: /* glsl */ `
      attribute vec4 iBase, iSpan, iUv, iLook;
      attribute float iShade;
      uniform float uTime;
      uniform vec2 uRange;
      varying vec3 vWorld, vLeft;
      varying vec2 vUv;
      varying vec3 vLook;
      varying vec2 vEdge;
      void main() {
        float side = mix(iSpan.x, iSpan.y, position.x);
        float up = mix(iSpan.z, iSpan.w, position.y);
        float blow = sin(uTime * 0.9 + iBase.z * 1.7) + 0.5 * sin(uTime * 2.1 + iBase.z * 3.1);
        side += blow * iLook.y * up * position.y * 0.35;
        vec3 right = vec3(cos(iLook.x), 0.0, sin(iLook.x));
        vec3 world = vec3(iBase.x, up, iBase.y) + right * side;
        vWorld = world;
        vLeft = -right;
        vUv = vec2(mix(iUv.x, iUv.z, position.x), mix(iUv.y, iUv.w, position.y));
        vLook = vec3(iLook.z, iLook.w, iShade);
        vEdge = vec2(side * iLook.z, up);
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
        // Hors de la portion visible du fleuve : la carte est repliée.
        if (iBase.z < uRange.x || iBase.z > uRange.y) gl_Position = vec4(0.0, 0.0, -2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${AIR}
      ${LAMP_LIGHT}
      uniform sampler2D uAtlas;
      varying vec3 vWorld, vLeft;
      varying vec2 vUv;
      varying vec3 vLook;
      varying vec2 vEdge;
      void main() {
        if (vWorld.y < 0.0) discard;
        vec4 texel = texture2D(uAtlas, vUv);
        float alpha = texel.a;
        if (abs(vLook.x) > 0.5) {
          // La lisière descend vers l'eau au lieu de finir par un mur.
          vec2 q = vec2(vEdge.x, vEdge.y) + vLook.z * 37.0;
          float rough = noise(q * 0.8) * 2.6 + noise(q * 3.4) * 0.9 + noise(q * 11.0) * 0.35;
          alpha *= smoothstep(0.0, 0.10, vEdge.x + 1.2 - vEdge.y * 0.62 + rough - 1.6);
        }
        // Bord net quelle que soit la distance.
        alpha = clamp((alpha - 0.42) / max(fwidth(alpha), 0.0001) + 0.5, 0.0, 1.0);
        if (alpha < 0.5 && uMirror > 0.5) discard;
        if (alpha < 0.02) discard;

        vec3 leaf = texel.rgb * texel.rgb / max(texel.a, 0.12);
        if (vLook.y > 0.5) leaf = leaf.bgr;
        vec3 green = mix(vec3(0.27, 0.36, 0.17), vec3(0.25, 0.38, 0.30), uNight) * vLook.z;

        float toSun = dot(vLeft, uSun);
        float bank = dot(normalize(vec3(cameraPosition.x - vWorld.x, 0.0, cameraPosition.z - vWorld.z)), vLeft);
        float fromLeft = clamp(0.5 + bank * 1.4 + toSun, 0.0, 1.0);
        vec3 light = (uZenith * 0.9 + uMid * 0.6) * leaf.g
          + (uSunColor * 0.13 + uHorizon * 0.20) * mix(leaf.b, leaf.r, fromLeft)
          + uHorizon * 0.05;
        light += lampLight(vWorld, vLeft, leaf);
        vec3 color = haze(green * light, vWorld);
        gl_FragColor = vec4(finish(color), alpha);
      }
    `,
  });
  const trees = new Mesh(geometry, leaves);
  trees.frustumCulled = false;
  trees.renderOrder = 2;

  // La terre sous les arbres : deux rubans.
  const steps = Math.floor((river.end + 10) / 3);
  const verts = [];
  const faces = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i <= steps; i += 1) {
      const s = -10 + i * 3;
      const start = verts.length / 3;
      for (const [out, y] of [[-0.5, -0.25], [0.5, 0.16], [4, 0.45], [34, 1.0]]) {
        const p = river.place(s, side * (river.width(s) + out + Math.sin(s * 0.8 + side) * 0.3));
        verts.push(p.x, y, p.z);
      }
      if (i < steps) for (let k = 0; k < 3; k += 1) faces.push(start + k, start + k + 1, start + k + 4, start + k + 1, start + k + 5, start + k + 4);
    }
  }
  // La clairière du pavillon.
  const first = verts.length / 3;
  const rows = [[1.6, -0.3], [2.6, 0.25], [9, 0.7], [40, 1.2]];
  rows.forEach(([ahead, y], j) => {
    for (let i = 0; i <= 12; i += 1) {
      const p = river.place(far + ahead + (j < 2 ? Math.sin(i * 1.9) * 0.5 : 0), (i - 6) * 5);
      verts.push(p.x, y, p.z);
      if (j && i) {
        const n = first + j * 13 + i;
        faces.push(n, n - 1, n - 14, n, n - 14, n - 13);
      }
    }
  });
  const ground = new BufferGeometry();
  ground.setAttribute("position", new BufferAttribute(new Float32Array(verts), 3));
  ground.setIndex(faces);
  const soil = new Mesh(ground, new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...air, uSoil: { value: new Color("#4a3a2a") } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vWorld = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${AIR}
      ${LAMP_LIGHT}
      uniform vec3 uSoil;
      varying vec3 vWorld;
      void main() {
        if (uMirror > 0.5 && vWorld.y < 0.0) discard;
        float rough = 0.55 + 0.6 * noise(vWorld.xz * 1.7) * noise(vWorld.xz * 6.0 + 3.0);
        vec3 light = (uZenith + uMid * 0.6) * 0.55 + uHorizon * 0.12;
        light += lampLight(vWorld, vec3(1.0, 0.0, 0.0), vec3(0.2, 1.6, 0.2));
        gl_FragColor = vec4(finish(haze(uSoil * rough * light, vWorld)), 1.0);
      }
    `,
  }));
  soil.frustumCulled = false;
  soil.renderOrder = 3;

  const object = new Group();
  object.add(trees, soil);

  function update(s) {
    range.value[0] = s - 3;
    range.value[1] = s + 175;
  }

  return { object, update };
}
