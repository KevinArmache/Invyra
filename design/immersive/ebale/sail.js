import {
  BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, LinearMipmapLinearFilter, MathUtils, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector3,
} from "three";

import { AIR } from "./glsl.js";
import { modelMesh } from "./matter.js";
import LIGHTS from "./lights.json";

const { half, top, low, y: DEEP } = LIGHTS.sailboat.sail;
const RATIO = (2 * half) / (top - low);

/** La photo du couple, recadrée au format de la voile. */
export async function loadPhoto(url) {
  const response = await fetch(url, { mode: "cors", credentials: "omit" });
  if (!response.ok) throw new Error(`photo : ${response.status}`);
  const image = await createImageBitmap(await response.blob());
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = Math.round(640 / RATIO);
  const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  canvas.getContext("2d").drawImage(image, (canvas.width - width) / 2, (canvas.height - height) * 0.14, width, height);
  image.close();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  return texture;
}

/** La pirogue à voile qu'on rattrape : sa voile porte le portrait. */
export function createSail(air, river, models, matter, photo) {
  const object = new Group();
  object.rotation.order = "YXZ";
  object.add(modelMesh(models.sailboat, matter));

  const cloth = new PlaneGeometry(1, 1, 18, 20);
  const geometry = new BufferGeometry();
  geometry.setIndex(cloth.index);
  geometry.setAttribute("position", new BufferAttribute(cloth.getAttribute("position").array, 3));
  geometry.setAttribute("uv", cloth.getAttribute("uv"));
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...air, uPhoto: { value: photo }, uHas: { value: photo ? 1 : 0 } },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorld, vNormal;
      varying vec2 vUv;
      vec3 shape(vec2 q) {
        float across = 1.0 - pow(abs(q.x * 2.0 - 1.0), 2.4);
        float belly = across * sin(q.y * 3.1416) * 0.34;
        float wave = sin(q.x * 7.0 + q.y * 3.0 - uTime * 1.9) * 0.022 + sin(q.y * 11.0 + q.x * 4.0 + uTime * 2.6) * 0.012;
        float breath = 1.0 + 0.10 * sin(uTime * 0.8);
        // Le bas de la voile est un peu plus large que le haut.
        float width = ${(2 * half).toFixed(3)} * mix(1.0, 0.94, q.y);
        return vec3((q.x - 0.5) * width, mix(${low.toFixed(3)}, ${top.toFixed(3)}, q.y), ${(-DEEP).toFixed(3)} + belly * breath + wave * sin(q.y * 3.1416));
      }
      void main() {
        vec3 p = shape(uv);
        vec3 a = shape(uv + vec2(0.02, 0.0)) - p;
        vec3 b = shape(uv + vec2(0.0, 0.02)) - p;
        vNormal = mat3(modelMatrix) * normalize(cross(a, b));
        vec4 world = modelMatrix * vec4(p, 1.0);
        vWorld = world.xyz;
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      ${AIR}
      uniform sampler2D uPhoto;
      uniform float uHas;
      varying vec3 vWorld, vNormal;
      varying vec2 vUv;
      void main() {
        if (uMirror > 0.5 && vWorld.y < 0.0) discard;
        vec3 n = normalize(vNormal);
        if (dot(n, cameraPosition - vWorld) < 0.0) n = -n;
        vec2 edge = min(vUv, 1.0 - vUv) * vec2(1.0, ${(1 / RATIO).toFixed(3)});
        float border = 1.0 - smoothstep(0.034, 0.037, min(edge.x, edge.y));
        float weave = 0.90 + 0.10 * noise(vUv * vec2(260.0, 320.0));
        float light = 0.62 + 0.36 * n.z + 0.22 * n.x;

        // La toile laisse passer le couchant : la photo est comme éclairée de dos.
        vec3 picture = texture2D(uPhoto, vUv).rgb * mix(vec3(1.05, 0.97, 0.88), vec3(1.0), uNight);
        vec3 shown = -log(1.0 - min(picture, 0.94)) * light;
        vec3 linen = vec3(0.80, 0.70, 0.56) * weave * (0.65 + uMid * 0.6 + uHorizon * 0.35) * light;
        float stitch = step(0.5, fract((vUv.x + vUv.y) * 60.0)) * (1.0 - smoothstep(0.0, 0.0022, abs(min(edge.x, edge.y) - 0.026)));
        linen *= 1.0 - 0.45 * stitch;
        vec3 color = mix(shown * weave, linen, mix(1.0, border, uHas));
        gl_FragColor = vec4(finish(mix(color, haze(color, vWorld), 0.4)), 1.0);
      }
    `,
  });
  const sail = new Mesh(geometry, material);
  sail.frustumCulled = false;
  object.add(sail);

  const flames = LIGHTS.sailboat.flames.map(() => new Vector3());

  /** Sans elle : les images fixes, où la page montre elle-même le portrait. */
  function hide() {
    material.visible = matter.visible = false;
  }

  function update(s, time) {
    // Elle avance moins vite que nous et s'écarte pour nous laisser passer.
    const gap = s - river.SAIL_AT;
    const early = Math.max(-gap - 22, 0);
    const place = river.SAIL_AT + gap * 0.42 + 7.6 + early * 0.5;
    // Au départ, elle est cachée par les arbres : elle sort d'un bras du fleuve.
    const hidden = 1 - MathUtils.smoothstep(gap, -56, -16);
    const aside = 0.25 + 2.3 * MathUtils.smoothstep(gap, 0.5, 9) + hidden * 17;
    const spot = river.place(place, -aside);
    object.visible = place > s - 4 && place < s + 90;
    if (!object.visible) return;
    object.position.set(spot.x, Math.sin(time * 0.8 + 2) * 0.03, spot.z);
    object.rotation.set(Math.sin(time * 0.6) * 0.010, -spot.heading - hidden * 0.35 + 0.05 * Math.sin(time * 0.31), Math.sin(time * 0.52 + 1) * 0.022);
    object.updateMatrixWorld();
    LIGHTS.sailboat.flames.forEach((flame, i) => flames[i].set(...flame).applyMatrix4(object.matrixWorld));
    if (!material.visible) for (const flame of flames) flame.y = -100;
  }

  return { object, update, hide, flames };
}
