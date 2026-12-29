import {
  CanvasTexture, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, PlaneGeometry, ShaderMaterial,
} from "three";

import { AIR, radiance } from "./glsl.js";

const LAYERS = 14;
const DEPTH = 0.85;

/** Écrit les lignes en blanc sur noir ; renvoie l'image et ses proportions. */
function write(lines, family) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const width = 1024;
  const base = 200;
  const small = (line) => line === "&";
  context.font = `400 ${base}px ${family}`;
  const widest = Math.max(...lines.map((line) => context.measureText(line).width * (small(line) ? 0.5 : 1)), 1);
  const size = Math.min(base * ((width - 40) / widest), 330);
  const steps = lines.map((line) => size * (small(line) ? 0.62 : 0.96));
  const height = Math.ceil(steps.reduce((sum, step) => sum + step, 0) + size * 0.16);
  canvas.width = width;
  canvas.height = height;
  context.fillStyle = "#000";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#fff";
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  let y = 0;
  lines.forEach((line, i) => {
    const px = small(line) ? size * 0.55 : size;
    context.font = `400 ${px}px ${family}`;
    y += steps[i];
    context.fillText(line, width / 2, y - (small(line) ? px * 0.06 : size * 0.10));
  });
  return { canvas, ratio: height / width };
}

/** Les noms, debout sur l'eau, face au soleil couchant. */
export function createNames(air, river, { lines, family, ivory }) {
  const { canvas, ratio } = write(lines, family);
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 8;

  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  geometry.setAttribute("uv", plane.getAttribute("uv"));
  geometry.setAttribute("iLayer", new InstancedBufferAttribute(new Float32Array(Array.from({ length: LAYERS }, (_, i) => i / (LAYERS - 1))), 1));
  geometry.instanceCount = LAYERS;

  const material = new ShaderMaterial({
    side: DoubleSide,
    alphaToCoverage: true,
    uniforms: { ...air, uText: { value: texture }, uIvory: { value: radiance(ivory) }, uGone: { value: 0 }, uDown: { value: 1 }, uSize: { value: [1, 1] } },
    vertexShader: /* glsl */ `
      attribute float iLayer;
      uniform vec2 uSize;
      uniform float uDown;
      varying vec3 vWorld;
      varying vec2 vUv;
      varying float vLayer;
      void main() {
        vec3 p = vec3(position.xy * uSize, -iLayer * ${DEPTH.toFixed(2)});
        p.y += uSize.y * (0.465 - uDown * 1.05);
        vec4 world = modelMatrix * vec4(p, 1.0);
        vWorld = world.xyz;
        vUv = uv;
        vLayer = iLayer;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      ${AIR}
      uniform sampler2D uText;
      uniform vec3 uIvory;
      uniform vec2 uSize;
      uniform float uGone;
      varying vec3 vWorld;
      varying vec2 vUv;
      varying float vLayer;
      void main() {
        if (vWorld.y < 0.0) discard;
        float ink = texture2D(uText, vUv).r;
        float shape = clamp((ink - 0.5) / max(fwidth(ink), 0.0001) + 0.5, 0.0, 1.0);

        // De près, les lettres s'envolent en braises.
        vec2 q = vUv * uSize;
        float ash = noise(q * 1.3) * 0.55 + noise(q * 4.7 + 9.0) * 0.30 + noise(q * 13.0) * 0.15;
        float left = ash + 0.28 - uGone * 1.45 + vUv.y * 0.12;
        shape *= smoothstep(0.0, 0.02, left);
        if (shape < 0.03 || (uMirror > 0.5 && shape < 0.5)) discard;
        float ember = uGone > 0.001 ? 1.0 - smoothstep(0.0, 0.09, left) : 0.0;

        float front = step(vLayer, 0.001);
        float low = exp(-vWorld.y * 0.55);
        vec3 face = uIvory * (0.74 + 0.22 * low) + uHorizon * 0.10;
        vec3 side = uFlame * mix(0.95, 0.30, vLayer);
        vec3 color = mix(side, face, front) + uFlame * ember * 3.0;
        gl_FragColor = vec4(finish(mix(color, haze(color, vWorld), 0.55)), shape);
      }
    `,
  });
  const object = new Mesh(geometry, material);
  object.frustumCulled = false;
  object.renderOrder = 1;
  const spot = river.at(river.NAMES_AT);
  object.position.set(spot.x, 0, spot.z);

  function resize(camera) {
    // Largeur visible à l'endroit où l'on découvre les noms.
    const seen = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect * (river.NAMES_AT - 1);
    const width = Math.min(seen * 0.80, 18.5, 11.5 / ratio);
    material.uniforms.uSize.value = [width, width * ratio];
  }

  /** 0 : sous l'eau ; 1 : debout. */
  function rise(value) {
    material.uniforms.uDown.value = 1 - value;
  }

  function update(s) {
    const gone = MathUtils.smoothstep(s, river.NAMES_AT - 30, river.NAMES_AT - 13);
    material.uniforms.uGone.value = gone;
    object.visible = gone < 0.999 && material.uniforms.uDown.value < 1;
  }

  return { object, resize, rise, update };
}
