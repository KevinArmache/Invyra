import {
  AdditiveBlending,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from "three";

import { NOISE } from "@/components/home/stage/shaders";
import { stage } from "@/components/home/stage/store";

/**
 * Toutes les flammes de la salle en un seul appel de dessin.
 *
 * Chaque flamme est un carré tourné vers la caméra. Son flou se calcule dans
 * le shader : nette au point de mise au point, elle devient ailleurs un
 * disque de lumière, comme sur une photo. Vue d'en haut, elle s'arrondit.
 */
function flameMaterial({ mirrored }) {
  return new ShaderMaterial({
    defines: mirrored ? { MIRRORED: "" } : {},
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      time: { value: 0 },
      lit: { value: 0 },
      wind: { value: 0 },
      focus: { value: 1 },
      aperture: { value: 0.01 },
      pixels: { value: 900 },
      strength: { value: mirrored ? 0.30 : 1 },
      flip: { value: mirrored ? -1 : 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 offset;
      attribute vec3 traits; // hasard, rang d'allumage, hauteur
      uniform float lit;
      uniform float focus;
      uniform float aperture;
      uniform float pixels;
      uniform float flip;    // -1 pour le reflet dans le sol
      varying vec2 vPoint;   // position dans le carré, en mètres
      varying vec3 vTraits;
      varying float vBlur;
      varying float vOn;
      varying float vUpright;
      varying float vSmall;
      void main() {
        float height = traits.z;
        vOn = clamp(lit - traits.y, 0.0, 1.0);
        vec3 middle = offset + vec3(0.0, height * 0.45, 0.0);
        middle.y *= flip;
        vec4 centre = viewMatrix * vec4(middle, 1.0);
        float depth = max(-centre.z, 0.01);
        vBlur = 0.5 * aperture * abs(depth - focus) / focus;

        // Jamais plus petite que quelques pixels : de loin, la bougie reste un point.
        float metre = pixels / depth;
        #ifdef MIRRORED
          float radius = max(height * 6.0, 6.0 / metre);
        #else
          float radius = max(max(height * 2.9, vBlur * 1.15), 5.0 / metre);
        #endif
        vSmall = clamp(1.0 - height * metre / 26.0, 0.0, 1.0);

        vec3 up = (viewMatrix * vec4(0.0, flip, 0.0, 0.0)).xyz;
        vUpright = length(up.xy);
        vec2 axis = vUpright > 0.001 ? up.xy / vUpright : vec2(0.0, 1.0);
        vec2 corner = position.xy * 2.0;
        vPoint = corner * radius;
        vTraits = traits;
        vec4 view = centre;
        view.xy += (vec2(axis.y, -axis.x) * corner.x + axis * corner.y) * radius * step(0.001, vOn);
        gl_Position = projectionMatrix * view;
        // Le halo passe devant la table qui porte la bougie.
        vec4 near = projectionMatrix * vec4(centre.xy, centre.z + min(radius, depth * 0.4), 1.0);
        gl_Position.z = near.z / near.w * gl_Position.w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float time;
      uniform float wind;
      uniform float strength;
      varying vec2 vPoint;
      varying vec3 vTraits;
      varying float vBlur;
      varying float vOn;
      varying float vUpright;
      varying float vSmall;
      ${NOISE}
      void main() {
        if (vOn <= 0.0) discard;
        #ifdef MIRRORED
          // Dans la pierre polie, la flamme s'étire et se perd.
          vec2 smear = vPoint / vec2(vTraits.z * 0.62, vTraits.z * 2.6);
          gl_FragColor = vec4(vec3(1.0, 0.60, 0.26) * exp(-dot(smear, smear)) * vOn * strength * vUpright, 1.0);
          return;
        #endif
        float seed = vTraits.x;
        float height = vTraits.z * (0.55 + 0.45 * vOn);
        float t = time * (1.5 + seed * 0.7) + seed * 57.0;
        float breath = 0.92 + 0.08 * noise(vec2(t * 2.3, seed * 7.0)) + 0.05 * noise(vec2(t * 6.1, seed));

        // La flamme : une goutte étirée, d'autant plus ronde qu'on la voit d'en haut.
        float tall = mix(0.42, 1.0, vUpright);
        vec2 q = vec2(vPoint.x / height, vPoint.y / (height * tall) + 0.45);
        float rise = clamp(q.y, 0.0, 1.0);
        float sway = (noise(vec2(q.y * 1.6 - t, seed * 13.0)) - 0.5) * 0.30 * rise * rise + wind * rise * rise;
        float width = 0.33 * pow(rise, 0.46) * pow(1.0 - rise, 0.66) * breath;
        float body = smoothstep(1.0, 0.18, abs(q.x - sway) / max(width, 0.001))
          * smoothstep(0.0, 0.06, q.y) * smoothstep(1.0, 0.9, q.y);
        vec3 flame = mix(vec3(1.0, 0.42, 0.07), vec3(1.0, 0.90, 0.62), smoothstep(0.12, 0.8, body));
        flame *= body * mix(0.42, 1.25, smoothstep(0.02, 0.34, q.y));
        flame += vec3(0.10, 0.20, 0.62) * body * smoothstep(0.24, 0.02, q.y);

        // Son halo.
        float r = length(vPoint) / height;
        float halo = 0.34 * exp(-r * 2.3) + 0.28 * exp(-r * 6.5);
        halo *= smoothstep(2.9, 1.6, r) * breath;
        // De loin, il ne reste que le point et sa lueur.
        vec3 dot2 = vec3(1.0, 0.80, 0.48) * exp(-r * r * mix(7.0, 1.6, vSmall)) * vSmall;

        // Hors de la mise au point : un disque, un peu plus vif au bord.
        float edge = length(vPoint) / max(vBlur, 0.0001);
        float disc = smoothstep(1.0, 0.90, edge) * (0.72 + 0.42 * smoothstep(0.55, 0.96, edge));
        float energy = clamp(height * height * 2.4 / max(vBlur * vBlur, 0.000001), 0.16, 0.85);
        float blurred = smoothstep(0.30, 1.0, vBlur / height);

        vec3 sharp = flame + vec3(1.0, 0.56, 0.20) * halo + dot2;
        vec3 soft = vec3(1.0, 0.66, 0.31) * disc * energy * breath;
        gl_FragColor = vec4(mix(sharp, soft, blurred) * vOn * strength, 1.0);
      }
    `,
  });
}

/**
 * @param {Array<{position: number[], order: number, height: number}>} candles
 *   `order` : rang d'allumage ; -1 pour une bougie toujours allumée.
 * @param {boolean} [options.mirrored]  le reflet des flammes dans le sol
 * @param {() => boolean} [options.visible]  moments où elles se voient
 */
export function createFlames(candles, { mirrored = false, visible = () => true } = {}) {
  const plane = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.getAttribute("position"));
  const offsets = new Float32Array(candles.length * 3);
  const traits = new Float32Array(candles.length * 3);
  candles.forEach(({ position, order, height }, index) => {
    offsets.set(position, index * 3);
    // Un hasard stable : la même salle à chaque visite.
    traits.set([(Math.sin(index * 91.7 + 3.1) * 0.5 + 0.5) % 1, order, height], index * 3);
  });
  geometry.setAttribute("offset", new InstancedBufferAttribute(offsets, 3));
  geometry.setAttribute("traits", new InstancedBufferAttribute(traits, 3));
  geometry.instanceCount = candles.length;

  const material = flameMaterial({ mirrored });
  const object = new Mesh(geometry, material);
  object.frustumCulled = false;
  object.renderOrder = mirrored ? 1 : 5;

  return {
    object,
    update({ camera, clock, size }) {
      object.visible = visible();
      if (!object.visible) return;
      const { uniforms } = material;
      uniforms.time.value = clock.elapsedTime;
      uniforms.lit.value = stage.lit;
      uniforms.wind.value = stage.wind;
      uniforms.focus.value = stage.focus;
      uniforms.aperture.value = stage.aperture;
      uniforms.pixels.value = size.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    },
  };
}
