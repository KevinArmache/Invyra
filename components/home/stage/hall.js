import {
  AdditiveBlending,
  Color,
  Group,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderTarget,
} from "three";

import { EXPOSE, NOISE } from "@/components/home/stage/shaders";
import { span, stage } from "@/components/home/stage/store";
import { lotusPlaces } from "@/lib/brand/lotus";
import { PRESENT } from "@/lib/home/story";

export const HALL_MODEL = "/3d/hall.glb";

/** Du dessin du lotus (100 × 78) vers la salle. Mêmes valeurs dans design/3d/hall.py. */
const SCALE = 0.26;
const CENTRE = [50, 39];
const TABLE_TOP = 0.76;

/** Zone couverte par la carte de lumière, vue d'en haut : côté et centre. */
const MAP_SIDE = 32;
const MAP_CENTRE = [0, 2];

/** Une place par personne présente, dans l'ordre où les bougies s'allument. */
export const PLACES = lotusPlaces(PRESENT).map(({ x, y, angle }) => ({
  x: (x - CENTRE[0]) * SCALE,
  z: (y - CENTRE[1]) * SCALE,
  angle,
}));

/** Les flammes des tables, pour createFlames. */
export const TABLE_FLAMES = PLACES.map(({ x, z }, order) => ({
  position: [x, TABLE_TOP + 0.082, z],
  order,
  height: 0.05,
}));

/** Une chaise de chaque côté, sauf là où deux tables se rejoignent. */
function chairs() {
  const kept = [];
  PLACES.forEach(({ x, z, angle }, order) => {
    for (const side of [1, -1]) {
      const cx = x - Math.sin(angle) * side * 0.8;
      const cz = z + Math.cos(angle) * side * 0.8;
      const blocked =
        PLACES.some((place) => Math.hypot(place.x - cx, place.z - cz) < 0.68) ||
        kept.some((chair) => Math.hypot(chair.x - cx, chair.z - cz) < 0.46);
      if (!blocked) kept.push({ x: cx, z: cz, turn: -angle + (side > 0 ? Math.PI : 0), order });
    }
  });
  return kept;
}

/**
 * La lumière des bougies, vue d'en haut : chaque bougie allumée y pose une
 * tache. Tout ce que contient la salle lit cette carte, une seule texture
 * redessinée quand une bougie s'allume.
 *   rouge : lumière sur les nappes ; vert : lueur au sol et alentour.
 */
function createLightMap() {
  const side = 2.6;
  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  const spots = new Float32Array(PLACES.length * 3);
  PLACES.forEach(({ x, z }, order) => spots.set([x, z, order], order * 3));
  geometry.setAttribute("spot", new InstancedBufferAttribute(spots, 3));
  geometry.instanceCount = PLACES.length;

  const material = new ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { lit: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 spot;
      uniform float lit;
      varying vec2 vPoint;
      varying float vOn;
      void main() {
        vOn = clamp(lit - spot.z, 0.0, 1.0);
        vPoint = position.xy * ${(side * 2).toFixed(1)};
        vec2 ground = (spot.xy + vPoint * step(0.001, vOn) - vec2(${MAP_CENTRE.map((v) => v.toFixed(1)).join(", ")}))
          / ${(MAP_SIDE / 2).toFixed(1)};
        gl_Position = vec4(ground, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vPoint;
      varying float vOn;
      void main() {
        float r2 = dot(vPoint, vPoint);
        float r = sqrt(r2);
        float fade = smoothstep(${side.toFixed(1)}, ${(side * 0.55).toFixed(1)}, r);
        // Bougie à 17 cm de la nappe ; le bougeoir fait de l'ombre à son pied.
        float cloth = pow(0.0289 / (0.0289 + r2), 1.5) * smoothstep(0.025, 0.085, r);
        // Au sol, la table arrête la lumière : elle ne reparaît que plus loin.
        float floor2 = pow(0.9 / (0.9 + r2), 1.5) * smoothstep(0.25, 1.3, r);
        gl_FragColor = vec4(cloth * fade * vOn, floor2 * fade * vOn, 0.0, 1.0);
      }
    `,
  });
  const spotsMesh = new Mesh(geometry, material);
  spotsMesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(spotsMesh);

  const target = new WebGLRenderTarget(1024, 1024, {
    type: HalfFloatType,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    depthBuffer: false,
  });
  const camera = new OrthographicCamera();
  const clear = new Color();
  let drawn = -1;

  return {
    texture: target.texture,
    draw(gl) {
      if (Math.abs(drawn - stage.lit) < 0.004) return;
      drawn = stage.lit;
      material.uniforms.lit.value = drawn;
      gl.getClearColor(clear);
      const alpha = gl.getClearAlpha();
      gl.setRenderTarget(target);
      gl.setClearColor(0x000000, 0);
      gl.clear();
      gl.render(scene, camera);
      gl.setRenderTarget(null);
      gl.setClearColor(clear, alpha);
    },
  };
}

/** Lecture de la carte de lumière, d'après une position dans la salle. */
const LIGHT_AT = /* glsl */ `
  uniform sampler2D lightMap;
  vec2 lightAt(vec2 ground) {
    vec2 at = (ground - vec2(${MAP_CENTRE.map((v) => v.toFixed(1)).join(", ")})) / ${MAP_SIDE.toFixed(1)} + 0.5;
    return texture2D(lightMap, at).rg;
  }
  const vec3 WARM = vec3(1.0, 0.72, 0.42);
  const vec3 MOON = vec3(0.30, 0.52, 0.66);
`;

function linenMaterial(lightMap) {
  return new ShaderMaterial({
    side: 2,
    uniforms: { lightMap: { value: lightMap }, moon: { value: 1 }, warmth: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec4 color;
      varying vec3 vWorld;
      varying vec3 vNormal2;
      varying float vShade;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal2 = normalize(mat3(modelMatrix) * normal);
        vShade = color.r;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float moon;
      uniform float warmth;
      varying vec3 vWorld;
      varying vec3 vNormal2;
      varying float vShade;
      ${EXPOSE}
      ${LIGHT_AT}
      void main() {
        vec2 light = lightAt(vWorld.xz) * warmth;
        // Le dessus reçoit les bougies de la table ; le tombé, celles d'en face.
        float top = smoothstep(0.55, 0.95, vNormal2.y);
        float warm = light.r * mix(0.16, 1.35, top) * vShade + light.g * 0.15 * vShade * mix(1.0, 0.25, top);
        float cold = (0.006 + 0.020 * max(-vNormal2.z, 0.0) + 0.012 * top) * moon * vShade;
        vec3 linen = vec3(0.86, 0.80, 0.68);
        gl_FragColor = vec4(expose(linen * (WARM * warm + MOON * cold)), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Couverts et chaises : une seule matière, colorée par les sommets. */
function propMaterial(lightMap, { candle }) {
  return new ShaderMaterial({
    uniforms: { lightMap: { value: lightMap }, lit: { value: 0 }, moon: { value: 1 }, warmth: { value: 1 } },
    defines: candle ? { CANDLE: "" } : {},
    vertexShader: /* glsl */ `
      attribute vec4 color;
      attribute float order;
      uniform float lit;
      uniform float moon;
      uniform float warmth;
      varying vec3 vLight;
      ${LIGHT_AT}
      void main() {
        #ifdef USE_INSTANCING
          mat4 place = modelMatrix * instanceMatrix;
        #else
          mat4 place = modelMatrix;
        #endif
        vec4 world = place * vec4(position, 1.0);
        vec3 facing = normalize(mat3(place) * normal);
        vec2 light = lightAt(world.xz) * warmth;
        vec3 received = MOON * (0.010 + 0.035 * max(-facing.z, 0.0)) * moon;
        #ifdef CANDLE
          // La bougie du couple de couverts, au milieu.
          float on = clamp(lit - order, 0.0, 1.0) * warmth;
          vec3 toFlame = vec3(0.0, 0.105, 0.0) - position;
          float d2 = max(dot(toFlame, toFlame), 0.004);
          received += WARM * on * 0.052 * max(dot(normal, toFlame) / sqrt(d2), 0.06) / d2;
          // La cire laisse passer la lumière de sa propre flamme.
          float glow = 1.0 - color.a;
          received += WARM * on * glow * mix(0.25, 2.6, smoothstep(0.01, 0.078, position.y));
          received += WARM * light.g * 0.16;
        #else
          // Les chaises regardent leur table : la lumière vient de devant.
          vec3 toTable = normalize(vec3(0.0, 0.55, 1.0));
          received += WARM * light.g * (0.10 + 0.55 * max(dot(normal, toTable), 0.0)) * smoothstep(0.0, 0.8, position.y + 0.1);
        #endif
        vLight = color.rgb * received;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vLight;
      ${EXPOSE}
      void main() {
        gl_FragColor = vec4(expose(vLight), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Hautes fenêtres du fond ; leur reflet dans le sol est le même mur, retourné. */
export const WINDOWS = [-10.4, -5.2, 0, 5.2, 10.4];
const WALL_Z = -13;
const SILL = 1.21;
const TALL = 5.15;

function windowMaterial({ mirrored }) {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: 2,
    uniforms: { blur: { value: 0.1 }, moon: { value: 1 }, strength: { value: mirrored ? 0.30 : 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vPoint;
      void main() {
        vPoint = uv * vec2(3.2, 7.15) - vec2(1.6, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float blur;
      uniform float moon;
      uniform float strength;
      varying vec2 vPoint;
      ${NOISE}
      float soft(float distance2, float edge) { return smoothstep(edge, -edge, distance2); }
      void main() {
        vec2 p = vPoint;
        float edge = max(blur, 0.02);
        // Une baie en plein cintre : un rectangle coiffé d'un demi-cercle.
        float spring = ${(TALL - 0.8).toFixed(2)};
        vec2 arch = vec2(p.x, max(p.y - spring, 0.0));
        float shape = max(length(arch) - 0.8, -p.y);
        float glass = soft(shape, edge);
        float bars = 1.0;
        bars -= soft(abs(p.x) - 0.030, edge) * 0.9 * min(1.0, 0.06 / edge);
        float row = abs(fract(p.y / 0.87 + 0.5) - 0.5) * 0.87;
        bars -= soft(row - 0.022, edge) * 0.9 * min(1.0, 0.05 / edge) * step(p.y, spring + 0.1);
        float sky = mix(0.35, 1.0, smoothstep(0.0, ${TALL.toFixed(2)}, p.y));
        sky *= 0.86 + 0.14 * noise(p * vec2(0.9, 0.6) + 4.0);
        vec3 color = vec3(0.17, 0.29, 0.35) * sky;
        gl_FragColor = vec4(color * glass * max(bars, 0.0) * moon * strength, 1.0);
      }
    `,
  });
}

function createWindows() {
  const group = new Group();
  const materials = [];
  for (const mirrored of [false, true]) {
    const material = windowMaterial({ mirrored });
    materials.push(material);
    for (const x of WINDOWS) {
      const pane = new Mesh(new PlaneGeometry(3.2, 7.15), material);
      const middle = SILL - 1 + 7.15 / 2;
      pane.position.set(x, mirrored ? -middle : middle, WALL_Z);
      pane.scale.y = mirrored ? -1 : 1;
      pane.renderOrder = mirrored ? 0 : 1;
      group.add(pane);
    }
  }
  return { group, materials };
}

/** Pierre sombre et polie, où la lune dessine les fenêtres. */
function floorMaterial(lightMap) {
  return new ShaderMaterial({
    depthWrite: false,
    uniforms: { lightMap: { value: lightMap }, moon: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float moon;
      varying vec3 vWorld;
      ${EXPOSE}
      ${NOISE}
      ${LIGHT_AT}
      void main() {
        vec2 light = lightAt(vWorld.xz);
        float grain = 0.75 + 0.35 * noise(vWorld.xz * 2.1) + 0.12 * noise(vWorld.xz * 13.0);
        vec3 color = WARM * light.g * 0.030 * grain;
        // Les taches de lune, étirées depuis chaque fenêtre.
        float along = vWorld.z - (${WALL_Z.toFixed(1)});
        float across = abs(fract((vWorld.x - along * 0.16) / 5.2 + 0.5) - 0.5) * 5.2;
        float patch2 = smoothstep(0.95, 0.70, across) * smoothstep(1.3, 2.1, along) * smoothstep(9.0, 3.4, along)
          * step(abs(vWorld.x - along * 0.16), 12.8);
        patch2 *= 1.0 - 0.6 * smoothstep(0.06, 0.02, across);
        color += MOON * patch2 * 0.020 * moon * grain;
        gl_FragColor = vec4(expose(color), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

const UP = new Vector3(0, 1, 0);

/** Répète un objet dans la salle ; `order` le relie à sa bougie. */
function repeat(source, material, spots) {
  const geometry = source.geometry.clone();
  geometry.setAttribute("order", new InstancedBufferAttribute(new Float32Array(spots.map((spot) => spot.order)), 1));
  const mesh = new InstancedMesh(geometry, material, spots.length);
  // La géométrie compressée garde son échelle sur l'objet : on la reporte.
  source.updateWorldMatrix(true, false);
  geometry.applyMatrix4(source.matrixWorld);
  const matrix = new Matrix4();
  const turn = new Quaternion();
  spots.forEach((spot, index) => {
    turn.setFromAxisAngle(UP, spot.turn);
    matrix.compose(new Vector3(spot.x, spot.y ?? 0, spot.z), turn, new Vector3(1, 1, 1));
    mesh.setMatrixAt(index, matrix);
  });
  mesh.frustumCulled = false;
  return mesh;
}

/** La salle entière : tables, couverts, chaises, fenêtres et sol. */
export function createHall(scene, { pedestalAt }) {
  const object = new Group();
  const map = createLightMap();
  const linen = linenMaterial(map.texture);
  const place = propMaterial(map.texture, { candle: true });
  const furniture = propMaterial(map.texture, { candle: false });
  const floor = floorMaterial(map.texture);
  const windows = createWindows();

  const ground = new Mesh(new PlaneGeometry(90, 90), floor);
  ground.rotation.x = -Math.PI / 2;
  ground.renderOrder = -10;

  const tables = scene.getObjectByName("tables").clone();
  tables.material = linen;
  tables.frustumCulled = false;

  const pedestal = scene.getObjectByName("pedestal").clone();
  pedestal.material = furniture;
  pedestal.geometry = pedestal.geometry.clone();
  pedestal.geometry.setAttribute(
    "order",
    new InstancedBufferAttribute(new Float32Array(pedestal.geometry.getAttribute("position").count), 1),
  );
  const foot = new Group();
  foot.add(pedestal);
  foot.position.set(...pedestalAt);

  // Le mobilier ne sort de l'ombre que lorsque la caméra se tourne vers lui.
  const furnished = new Group();
  furnished.add(
    tables,
    repeat(scene.getObjectByName("place"), place,
      PLACES.map(({ x, z, angle }, order) => ({ x, y: TABLE_TOP, z, turn: -angle, order }))),
    repeat(scene.getObjectByName("chair"), furniture, chairs()),
    foot,
  );
  object.add(ground, windows.group, furnished);

  return {
    object,
    update({ gl, camera }) {
      map.draw(gl);
      place.uniforms.lit.value = stage.lit;
      // Derrière le carton-réponse, on ne garde que les lueurs, floues.
      const away = stage.shown > 5.68 && stage.shown < 6.62;
      const seen = span(stage.shown, 1.6, 2);
      const back = stage.shown < 6 ? 1 - span(stage.shown, 5.5, 5.66) : span(stage.shown, 6.62, 6.95);
      furnished.visible = seen > 0 && !away;
      for (const material of [linen, place, furniture]) {
        material.uniforms.moon.value = stage.moon * seen * back;
        material.uniforms.warmth.value = back;
      }
      for (const material of [floor, ...windows.materials]) material.uniforms.moon.value = stage.moon;
      const depth = Math.abs(camera.position.z - WALL_Z);
      const blur = (0.5 * stage.aperture * Math.abs(depth - stage.focus)) / stage.focus;
      windows.materials[0].uniforms.blur.value = blur;
      windows.materials[1].uniforms.blur.value = blur + 0.18;
    },
  };
}
