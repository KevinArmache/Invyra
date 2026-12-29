import { Color, Vector2, Vector3, Vector4 } from "three";

/** Lanternes qui éclairent la végétation en même temps. */
export const LAMPS = 4;

/**
 * Lumière du moment, partagée par toutes les matières : chacune reçoit ces
 * objets eux-mêmes, un seul changement suffit pour toute la scène.
 */
export function createAir() {
  return {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uSun: { value: new Vector3(0, 0.05, -1) },
    uSunColor: { value: new Color() },
    uZenith: { value: new Color() },
    uMid: { value: new Color() },
    uHorizon: { value: new Color() },
    uFlame: { value: new Color() },
    uFog: { value: 0.011 },
    // 1 pendant le rendu du reflet : couleurs en racine carrée, rien sous l'eau.
    uMirror: { value: 0 },
    uLamps: { value: Array.from({ length: LAMPS }, () => new Vector4(0, -100, 0, 0)) },
    uScreen: { value: new Vector2(1, 1) },
  };
}

/** Couleur d'écran voulue → lumière à donner aux shaders (inverse de `finish`). */
export function radiance(css, target = new Color()) {
  target.set(css);
  for (const channel of ["r", "g", "b"]) target[channel] = -Math.log(1 - Math.min(target[channel], 0.985));
  return target;
}

export const AIR = /* glsl */ `
  uniform float uTime, uNight, uFog, uMirror;
  uniform vec3 uSun, uSunColor, uZenith, uMid, uHorizon, uFlame;
  uniform vec4 uLamps[${LAMPS}];
  uniform vec2 uScreen;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  /* Couleur du ciel dans une direction, sans nuages ni étoiles. */
  vec3 skyLight(vec3 d) {
    float h = clamp(abs(d.y), 0.0, 1.0);
    vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.20, h));
    c = mix(c, uZenith, smoothstep(0.10, 0.60, h));
    float a = max(dot(d, uSun), 0.0);
    return c + uSunColor * (0.05 * pow(a, 5.0) + 0.16 * pow(a, 40.0) + 0.34 * pow(a, 420.0));
  }

  /* L'air entre l'œil et l'objet : le lointain prend la couleur du ciel. */
  vec3 haze(vec3 color, vec3 world) {
    vec3 v = world - cameraPosition;
    float d = length(v);
    float f = 1.0 - exp(-pow(d * uFog, 1.35));
    vec3 dir = normalize(vec3(v.x, abs(v.y) * 0.35 + d * 0.02, v.z));
    return mix(color, skyLight(dir) * mix(0.80, 0.92, uNight), f);
  }

  vec3 toScreen(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }

  /* Exposition douce, puis encodage ; un grain infime évite les bandes. */
  vec3 finish(vec3 light) {
    vec3 c = 1.0 - exp(-max(light, 0.0));
    if (uMirror > 0.5) return sqrt(c);
    return toScreen(c) + (hash(gl_FragCoord.xy * 0.37 + fract(uTime)) - 0.5) / 200.0;
  }
`;
