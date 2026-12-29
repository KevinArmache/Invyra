import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";

import { ATLAS, ATLAS_SIDE } from "@/components/home/stage/atlas";
import { EXPOSE, FLAME, NOISE, paperMaterial } from "@/components/home/stage/shaders";
import { span, stage } from "@/components/home/stage/store";
import { pictureTexture } from "@/components/home/stage/warm";

/** À charger avant createPapers. */
export const PAPERS_PICTURES = ["/3d/papers.webp", "/3d/papers-foil.webp"];

const RADIANS = Math.PI / 180;
const TABLE_RADIUS = 0.614;
/** Épaisseur d'une carte, et d'un carton plié en deux. */
const THIN = 0.0006;
const FOLDED = 0.0016;

/**
 * Ce qui se pose sur la table : place (x, z) et angle vu d'en haut, dans le
 * repère de la table ; `level` : nombre de cartons en dessous. `land` et
 * `leave` : moments du récit où il arrive, puis repart. `lean` : carton
 * debout, plié en chevalet.
 */
const PAPERS = [
  { id: "soiree", at: [-0.04, -0.15], turn: 8, lean: 17, land: 3.86 },
  { id: "sceau", at: [-0.165, 0.015], turn: 10, level: 0, land: 3.9, fold: true },
  { id: "kitenge", at: [-0.03, 0.055], turn: -7, level: 1, land: 3.94, fold: true },
  { id: "billet", at: [-0.145, 0.185], turn: 5, level: 2, land: 3.98 },
  { id: "kasai", at: [0.035, 0.19], turn: 15, level: 3, land: 4.02 },
  { id: "vitrail", at: [0.07, 0.215], turn: -3, level: 4, land: 4.05 },
  { id: "obsidienne", at: [0.115, 0.225], turn: -20, level: 5, land: 4.08 },
].map((paper, rank) => ({ ...paper, leave: 4.7 + rank * 0.014 }));

const PHOTOS = [
  { id: "photo-5", at: [-0.11, -0.16], turn: 5, level: 0 },
  { id: "photo-2", at: [-0.24, -0.03], turn: 11, level: 1 },
  { id: "photo-3", at: [0.0, -0.05], turn: -7, level: 2 },
  { id: "photo-1", at: [-0.12, 0.06], turn: 3, level: 3 },
  { id: "photo-6", at: [-0.21, 0.2], turn: -8, level: 2 },
  { id: "photo-4", at: [0.015, 0.17], turn: 9, level: 1 },
].map((photo, rank) => ({ ...photo, land: 4.82 + rank * 0.045, flutter: true }));

/** Marque-place au prénom du visiteur, debout derrière la bougie. */
const PLACE = { size: [0.098, 0.065], at: [0.12, -0.07], turn: -8, lean: 20, land: 3.92, leave: 4.78 };

const UP = new Vector3(0, 1, 0);
const euler = new Euler();
const tilt = new Quaternion();
const moved = new Vector3();

/** Pose au repos d'un carton : à plat, ou debout sur son bord bas. */
function restPose({ size, at, turn, lean = 0, level = 0, fold = false }) {
  const thick = fold ? FOLDED : THIN;
  const quaternion = new Quaternion().setFromAxisAngle(UP, turn * RADIANS);
  const position = new Vector3(at[0], thick / 2 + level * FOLDED * 0.9 + 0.0002, at[1]);
  if (lean) {
    // La face d'une boîte regarde vers le haut : on la redresse.
    tilt.setFromEuler(euler.set((90 - lean) * RADIANS, 0, 0));
    quaternion.multiply(tilt);
    position.y = (size[1] / 2) * Math.cos(lean * RADIANS);
  }
  return { position, quaternion, scale: new Vector3(size[0], thick, size[1]) };
}

/** Le volet arrière d'un chevalet : il rejoint le premier au sommet. */
function backPose(paper) {
  const { lean, turn, size } = paper;
  const depth = size[1] * Math.sin(lean * RADIANS);
  const at = [paper.at[0] - Math.sin(turn * RADIANS) * depth, paper.at[1] - Math.cos(turn * RADIANS) * depth];
  const pose = restPose({ ...paper, at });
  pose.quaternion.setFromAxisAngle(UP, turn * RADIANS + Math.PI);
  pose.quaternion.multiply(tilt.setFromEuler(euler.set((90 - lean) * RADIANS, 0, 0)));
  return pose;
}

/**
 * Pose d'un carton à un moment du récit. Il arrive d'en haut en se
 * redressant ; il repart de même, vers les invités.
 */
function poseAt(matrix, { rest, land, leave, flutter }, rank, time) {
  const down = span(time, land, land + (flutter ? 0.26 : 0.2));
  const gone = leave ? span(time, leave, leave + 0.13) : 0;
  const air = 1 - down;
  if (down === 0 || gone === 1) return matrix.makeScale(0, 0, 0);
  const side = rank % 2 === 0 ? 1 : -1;
  moved.copy(rest.position);
  moved.y += air * air * 0.62 + gone * gone * 0.75;
  moved.z += air * 0.16 - gone * 0.2;
  moved.x += side * air * air * (flutter ? 0.12 : 0.05);
  tilt.setFromEuler(
    euler.set(
      air * 0.5 + gone * 0.9 + (flutter ? Math.sin(air * 5 + rank) * air * 0.5 : 0),
      side * air * (flutter ? 0.9 : 0.3),
      side * air * (flutter ? 0.6 : 0.25),
    ),
  );
  tilt.multiply(rest.quaternion);
  return matrix.compose(moved, tilt, rest.scale);
}

function paperSheetMaterial(map, foil) {
  return new ShaderMaterial({
    uniforms: {
      map: { value: map },
      foilMap: { value: foil },
      flame: { value: new Vector3() },
      glow: { value: 1 },
      hall: { value: 0.46 },
      sweep: { value: new Vector3() },
    },
    vertexShader: /* glsl */ `
      attribute vec4 rect;
      varying vec2 vUv;
      varying float vPrinted;
      varying vec3 vWorld;
      varying vec3 vNormal2;
      void main() {
        // Seule la face du dessus est imprimée ; la tranche reste en papier.
        vPrinted = rect.z > 0.0 ? step(0.5, normal.y) : 0.0;
        vUv = rect.xy + uv * rect.zw;
        mat4 place = modelMatrix * instanceMatrix;
        vec4 world = place * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal2 = normalize(mat3(place) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform sampler2D foilMap;
      uniform vec3 flame;
      uniform float glow;
      uniform float hall;
      uniform vec3 sweep;
      varying vec2 vUv;
      varying float vPrinted;
      varying vec3 vWorld;
      varying vec3 vNormal2;
      ${EXPOSE}
      ${NOISE}
      void main() {
        vec3 albedo = mix(vec3(0.80, 0.74, 0.62), texture2D(map, vUv).rgb, vPrinted);
        float foil = vPrinted * (1.0 - texture2D(foilMap, vUv).r);
        vec3 normal = normalize(vNormal2);
        vec3 toFlame = flame - vWorld;
        float reach2 = max(dot(toFlame, toFlame), 0.0012);
        float lit = max(dot(normal, toFlame) / sqrt(reach2), 0.0);
        vec3 warm = vec3(1.0, 0.74, 0.46);
        vec3 light = warm * 0.041 * lit / reach2 * glow
          + vec3(1.0, 0.80, 0.56) * hall * (0.55 + 0.45 * normal.y);
        vec3 color = albedo * light;

        // La dorure ne renvoie pas la lumière, elle la reflète : la bougie, et
        // les lueurs de la salle, qui glissent quand la main bouge.
        vec3 grain = vec3(noise(vWorld.xz * 900.0) - 0.5, 0.0, noise(vWorld.zx * 870.0) - 0.5) * 0.10;
        vec3 view = normalize(cameraPosition - vWorld);
        vec3 mirror = reflect(-view, normalize(normal + grain));
        float candle = pow(max(dot(mirror, normalize(toFlame + sweep * 0.16)), 0.0), 18.0);
        float bands = 0.5 + 0.5 * sin(dot(vWorld.xz, vec2(41.0, 23.0)) + vWorld.y * 30.0 + sweep.x * 5.0 + sweep.z * 3.0);
        vec3 gold = vec3(0.72, 0.45, 0.16) * (0.22 + 1.1 * bands * bands * bands)
          + vec3(1.0, 0.80, 0.46) * candle * 2.2 * glow;
        color = mix(color, gold, foil);
        gl_FragColor = vec4(expose(color), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Les ombres au sol de la table, dans une seule géométrie : un contour flou
 * sous ce qui est à plat, une ombre portée derrière ce qui est debout.
 */
function shadowGeometry(items, flame) {
  const positions = [];
  const local = [];
  const half = [];
  const rank = [];
  const index = [];
  const push = (corners, points, box, order) => {
    const first = positions.length / 3;
    corners.forEach((corner, i) => {
      positions.push(corner.x, corner.y, corner.z);
      local.push(...points[i]);
      half.push(...box);
      rank.push(order);
    });
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  };
  items.forEach(({ size: [width, height], lean, turn, at, rest }, order) => {
    const angle = turn * RADIANS;
    const right = new Vector3(Math.cos(angle), 0, -Math.sin(angle));
    const toward = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    if (!lean) {
      const margin = 0.012;
      const drop = rest.position.y - 0.0002;
      // L'ombre s'écarte un peu de la bougie.
      const away = new Vector3(at[0] - flame.x, 0, at[1] - flame.z).normalize().multiplyScalar(0.0028);
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      push(
        corners.map(([u, v]) =>
          new Vector3(at[0], drop, at[1]).add(away)
            .addScaledVector(right, u * (width / 2 + margin))
            .addScaledVector(toward, -v * (height / 2 + margin))),
        corners.map(([u, v]) => [u * (width / 2 + margin), v * (height / 2 + margin)]),
        [width / 2, height / 2, 0.009], order,
      );
      return;
    }
    // Debout : les coins du haut, projetés depuis la flamme sur le plateau.
    const top = height * Math.cos(lean * RADIANS);
    const base = new Vector3(at[0], 0.0004, at[1]).addScaledVector(toward, (height / 2) * Math.sin(lean * RADIANS));
    const foot = [-1, 1].map((u) => base.clone().addScaledVector(right, (u * width) / 2));
    const reach = top < flame.y * 0.8 ? flame.y / (flame.y - top) : 5;
    const far = foot.map((corner) => {
      const tip = corner.clone().addScaledVector(toward, -height * Math.sin(lean * RADIANS));
      return new Vector3(flame.x + (tip.x - flame.x) * reach, 0.0004, flame.z + (tip.z - flame.z) * reach);
    });
    push([foot[0], foot[1], far[1], far[0]], [[-1, 0], [1, 0], [1, 1], [-1, 1]], [0, 0, 0], order);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("local", new BufferAttribute(new Float32Array(local), 2));
  geometry.setAttribute("box", new BufferAttribute(new Float32Array(half), 3));
  geometry.setAttribute("rank", new BufferAttribute(new Float32Array(rank), 1));
  geometry.setIndex(index);
  return geometry;
}

function shadowMaterial(count) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: 2,
    uniforms: { present: { value: new Float32Array(count) } },
    vertexShader: /* glsl */ `
      attribute vec2 local;
      attribute vec3 box;
      attribute float rank;
      uniform float present[${count}];
      varying vec2 vLocal;
      varying vec3 vBox;
      varying vec3 vTable;
      varying float vPresent;
      void main() {
        vLocal = local;
        vBox = box;
        vTable = position;
        vPresent = present[int(rank + 0.5)];
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vLocal;
      varying vec3 vBox;
      varying vec3 vTable;
      varying float vPresent;
      ${EXPOSE}
      void main() {
        float shade;
        if (vBox.x > 0.0) {
          vec2 off = max(abs(vLocal) - vBox.xy, 0.0);
          shade = 0.62 * smoothstep(vBox.z, 0.0, length(off));
        } else {
          // Plus on s'éloigne du carton, plus l'ombre est douce.
          float soft = mix(0.03, 0.45, vLocal.y);
          shade = 0.55 * smoothstep(1.0, 1.0 - soft, abs(vLocal.x)) * smoothstep(1.0, 0.35, vLocal.y);
        }
        shade *= vPresent * smoothstep(${TABLE_RADIUS.toFixed(3)}, ${(TABLE_RADIUS - 0.02).toFixed(3)}, length(vTable.xz));
        gl_FragColor = vec4(NIGHT, shade);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Tout ce qui se pose sur la table d'accueil, à la quatrième scène et après. */
export function createPapers([printed, gilded], placeCard, position) {
  const map = pictureTexture(printed);
  const foil = pictureTexture(gilded, { color: false });
  const flame = new Vector3(...position).add(FLAME);
  const flat = [...PAPERS, ...PHOTOS].map((item) => {
    const size = ATLAS[item.id].size;
    return { ...item, size, rest: restPose({ ...item, size }) };
  });
  const place = { ...PLACE, rest: restPose(PLACE) };
  const standing = [...flat.filter(({ lean }) => lean), place];
  // Le dos des chevalets n'est pas imprimé.
  const backs = standing.map((item) => ({ ...item, id: null, rest: backPose(item) }));
  const sheets = [...flat, ...backs];

  const geometry = new BoxGeometry(1, 1, 1);
  const rects = new Float32Array(sheets.length * 4);
  sheets.forEach(({ id }, i) => {
    if (!id) return;
    // Le bas du carton d'abord : la première ligne de l'image est en haut.
    const [x, y, width, height] = ATLAS[id].box;
    rects.set([x, y + height, width, -height].map((v) => v / ATLAS_SIDE), i * 4);
  });
  geometry.setAttribute("rect", new InstancedBufferAttribute(rects, 4));
  const material = paperSheetMaterial(map, foil);
  material.uniforms.flame.value.copy(flame);
  const mesh = new InstancedMesh(geometry, material, sheets.length);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;

  // Le marque-place porte l'écriture du visiteur : sa propre texture.
  const front = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), paperMaterial({ map: placeCard }));
  front.material.uniforms.flame.value.copy(flame);
  front.material.uniforms.air.value.set(1, 0.8, 0.56);
  front.material.uniforms.ambient.value = 0.3;
  front.matrixAutoUpdate = false;
  front.frustumCulled = false;

  const shaded = [...flat, place];
  const shadows = new Mesh(shadowGeometry(shaded, FLAME), shadowMaterial(shaded.length));
  shadows.frustumCulled = false;
  shadows.renderOrder = 1;

  const object = new Group();
  object.position.set(...position);
  object.add(shadows, mesh, front);
  const matrix = new Matrix4();
  let drawn = -1;

  return {
    object,
    update() {
      const time = stage.shown;
      object.visible = time > 3.84 && time < 7.6;
      if (!object.visible) return;
      material.uniforms.glow.value = stage.glow;
      front.material.uniforms.glow.value = stage.glow;
      material.uniforms.sweep.value.set(stage.pointer.x, 0, -stage.pointer.y);
      if (time === drawn) return;
      drawn = time;
      sheets.forEach((sheet, rank) => mesh.setMatrixAt(rank, poseAt(matrix, sheet, rank, time)));
      mesh.instanceMatrix.needsUpdate = true;
      front.matrix.copy(poseAt(matrix, place, 0, time));
      front.matrixWorldNeedsUpdate = true;
      const { present } = shadows.material.uniforms;
      shaded.forEach(({ land, leave, flutter }, rank) => {
        const down = span(time, land + 0.08, land + (flutter ? 0.26 : 0.2));
        present.value[rank] = down * (1 - (leave ? span(time, leave, leave + 0.05) : 0));
      });
    },
  };
}
