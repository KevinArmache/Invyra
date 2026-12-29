import { AdditiveBlending, BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from "three";

import { AIR } from "./glsl.js";

export const FLAME = 0;
export const FIREFLY = 1;
export const FLOATING = 2;
export const HALO = 3;

/**
 * Toutes les lueurs en un seul dessin : flammes, bougies, lucioles, lumières
 * posées sur l'eau. `group` désigne ce qui les allume, `quay` les marches du
 * pavillon (x, z, sinus et cosinus du cap), d'où partent les lumières de la fête.
 */
export function createGlows(air, items, groups, quay) {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const spots = new Float32Array(items.length * 4);
  const looks = new Float32Array(items.length * 4);
  items.forEach(({ x, y, z, size, power, group, kind = FLAME }, i) => {
    spots.set([x, y, z, (i * 0.618034) % 1], i * 4);
    looks.set([size, power, group, kind], i * 4);
  });
  const spot = new InstancedBufferAttribute(spots, 4);
  geometry.setAttribute("iSpot", spot);
  geometry.setAttribute("iLook", new InstancedBufferAttribute(looks, 4));
  geometry.instanceCount = items.length;

  const lit = new Float32Array(groups);
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { ...air, uLit: { value: lit }, uParty: { value: -1 }, uQuay: { value: quay } },
    vertexShader: /* glsl */ `
      attribute vec4 iSpot, iLook;
      uniform float uTime, uMirror, uParty, uNight;
      uniform vec4 uQuay;
      uniform float uLit[${groups}];
      varying vec2 vAt;
      varying float vPower, vKind;
      void main() {
        vec3 p = iSpot.xyz;
        float seed = iSpot.w * 6.2832;
        float size = iLook.x;
        float power = iLook.y * uLit[int(iLook.z + 0.5)];
        if (iLook.w < 0.5) {
          power *= 0.90 + 0.10 * sin(uTime * 7.3 + seed * 5.0 + sin(uTime * 3.1 + seed) * 2.0);
        } else if (iLook.w < 1.5) {
          p += vec3(sin(uTime * 0.31 + seed * 7.0) * 1.3, sin(uTime * 0.47 + seed * 3.0) * 0.45, cos(uTime * 0.27 + seed * 5.0) * 1.1);
          float blink = sin(uTime * (0.7 + iSpot.w * 0.6) + seed * 9.0);
          power *= 0.18 + 0.82 * smoothstep(-0.1, 0.9, blink);
        } else if (iLook.w < 2.5) {
          // Une petite lumière posée sur l'eau. Les unes partent du ponton vers
          // l'invité, les autres quittent sa pirogue et s'ouvrent en éventail.
          float age = max(uParty - iSpot.w * 3.2, 0.0);
          float go = 1.0 - exp(-age * 0.26);
          float mine = step(0.5, fract(iSpot.w * 7.0));
          float ahead = mix(mix(0.8, 3.0 + iSpot.w * 9.0, go), mix(9.0, 2.5 + iSpot.w * 6.0, go), mine);
          float aside = p.x * mix(mix(0.4, 0.22, mine), 1.0 + 0.3 * iSpot.w, go);
          ahead += sin(uTime * 0.25 + seed) * 0.25;
          aside += sin(uTime * 0.21 + seed * 3.0) * 0.3;
          p = vec3(uQuay.x + uQuay.w * aside - uQuay.z * ahead, 0.13 + sin(uTime * 1.1 + seed) * 0.02, uQuay.y + uQuay.z * aside + uQuay.w * ahead);
          power *= smoothstep(0.0, 1.2, age) * (0.9 + 0.1 * sin(uTime * 6.0 + seed * 4.0));
        }
        vec4 eye = viewMatrix * vec4(p, 1.0);
        float dist = -eye.z;
        // De loin, une flamme reste un point visible.
        size = max(size, dist * 0.011);
        eye.xy += position.xy * size;
        eye.z += min(size * 0.35, 0.25);
        vAt = position.xy;
        vKind = iLook.w;
        vPower = power * exp(-max(dist - 14.0, 0.0) * 0.013);
        gl_Position = power < 0.004 || dist < 0.35 || dist > 150.0 ? vec4(0.0, 0.0, -2.0, 1.0) : projectionMatrix * eye;
      }
    `,
    fragmentShader: /* glsl */ `
      ${AIR}
      varying vec2 vAt;
      varying float vPower, vKind;
      void main() {
        float d = length(vAt);
        if (d > 1.0) discard;
        float rest = (1.0 - d) * (1.0 - d);
        float glow = 0.20 * rest + (0.55 * exp(-d * d * 26.0) + 1.6 * exp(-d * d * 260.0)) * step(vKind, 2.5);
        vec3 tone = mix(uFlame, uFlame.brg * 0.4 + vec3(0.5, 0.9, 0.2) * 0.5, vKind > 0.5 && vKind < 1.5 ? 0.35 : 0.0);
        vec3 c = 1.0 - exp(-(tone * glow + glow * glow * 0.25) * vPower);
        gl_FragColor = vec4(uMirror > 0.5 ? c * 0.9 : c, 1.0);
      }
    `,
  });
  const object = new Mesh(geometry, material);
  object.frustumCulled = false;
  object.renderOrder = 30;

  /** Déplace la lueur `i` (celles des pirogues bougent). */
  function move(i, { x, y, z }) {
    spots[i * 4] = x;
    spots[i * 4 + 1] = y;
    spots[i * 4 + 2] = z;
    spot.needsUpdate = true;
  }

  return { object, lit, move, party: material.uniforms.uParty };
}
