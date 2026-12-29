import { Color, ShaderMaterial, Vector3 } from "three";

/** Couleur de la page : ce que devient tout objet sans lumière. */
export const NIGHT = "#0a1512";

/** Position de la flamme de la table d'accueil, dans le repère de la table. */
export const FLAME = new Vector3(0.172, 0.0985, 0.088);

const night = new Color(NIGHT);

/**
 * Exposition : la lumière sature en douceur, le noir vaut la nuit. Même
 * formule que `expose` dans design/3d/common.py, pour que les objets
 * calculés ici se posent sans couture sur les images cuites dans Blender.
 */
export const EXPOSE = /* glsl */ `
  const vec3 NIGHT = vec3(${night.r.toFixed(6)}, ${night.g.toFixed(6)}, ${night.b.toFixed(6)});
  vec3 expose(vec3 light) {
    return NIGHT + (1.0 - NIGHT) * (1.0 - exp(-max(light, 0.0)));
  }
`;

/** Bruit de valeur, assez pour une flamme ou un grain. */
export const NOISE = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
`;

/**
 * Objet dont la lumière est déjà dans la texture. `glow` suit la flamme ;
 * `second` et `blend` passent d'un éclairage à un autre.
 */
export function bakedMaterial(map, { second = null } = {}) {
  return new ShaderMaterial({
    uniforms: {
      map: { value: map },
      second: { value: second ?? map },
      blend: { value: 0 },
      glow: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform sampler2D second;
      uniform float blend;
      uniform float glow;
      varying vec2 vUv;
      ${EXPOSE}
      void main() {
        vec3 color = mix(texture2D(map, vUv).rgb, texture2D(second, vUv).rgb, blend);
        gl_FragColor = vec4(NIGHT + max(color - NIGHT, 0.0) * glow, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Papier éclairé par la bougie, calculé à chaque image : le rabat, le carton,
 * tout ce qui bouge. Un peu de lumière traverse la feuille.
 */
export function paperMaterial({ map = null, back = null, ink = null, power = 0.041, tile = 1, transparent = false } = {}) {
  return new ShaderMaterial({
    transparent,
    depthWrite: !transparent,
    side: 2,
    defines: { ...(map && { USE_FRONT: "" }), ...(back && { USE_BACK: "" }), ...(ink && { USE_INK: "" }) },
    uniforms: {
      front: { value: map },
      reverse: { value: back },
      ink: { value: ink },
      written: { value: 1 },
      tile: { value: tile },
      paper: { value: new Color("#efe6d2") },
      lining: { value: new Color("#1d3a31") },
      flame: { value: FLAME.clone() },
      warm: { value: new Vector3(1, 0.74, 0.46) },
      power: { value: power },
      ambient: { value: 0.028 },
      air: { value: new Vector3(0.45, 0.62, 0.66) },
      glow: { value: 1 },
      opacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float tile;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying vec3 vNormal2;
      void main() {
        vUv = uv * tile;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal2 = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      #ifdef USE_FRONT
        uniform sampler2D front;
      #endif
      #ifdef USE_BACK
        uniform sampler2D reverse;
      #endif
      #ifdef USE_INK
        uniform sampler2D ink;
        uniform float written;
      #endif
      uniform vec3 paper;
      uniform vec3 lining;
      uniform vec3 flame;
      uniform vec3 warm;
      uniform float power;
      uniform float ambient;
      uniform vec3 air;
      uniform float glow;
      uniform float opacity;
      varying vec2 vUv;
      varying vec3 vWorld;
      varying vec3 vNormal2;
      ${EXPOSE}
      ${NOISE}
      void main() {
        vec3 albedo = paper;
        float alpha = opacity;
        #ifdef USE_FRONT
          if (gl_FrontFacing) albedo = texture2D(front, vUv).rgb;
        #endif
        #ifdef USE_BACK
          if (!gl_FrontFacing) albedo = texture2D(reverse, vUv).rgb;
        #endif
        #ifdef USE_INK
          float edge = noise(vUv * vec2(60.0, 18.0)) * 0.08;
          float reach = smoothstep(0.0, 0.05, written * 1.12 - vUv.x - edge);
          alpha *= texture2D(ink, vUv).a * reach;
          albedo = vec3(0.030, 0.016, 0.009);
        #endif
        vec3 normal = normalize(vNormal2) * (gl_FrontFacing ? 1.0 : -1.0);
        vec3 toFlame = flame - vWorld;
        float reach2 = max(dot(toFlame, toFlame), 0.0012);
        float facing = dot(normal, toFlame) / sqrt(reach2);
        // Face éclairée, ou lumière qui traverse la feuille par l'autre côté.
        float lit = max(facing, 0.0) + 0.16 * max(-facing, 0.0);
        vec3 light = warm * power * lit / reach2 * glow + air * ambient;
        gl_FragColor = vec4(expose(albedo * light), alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}
