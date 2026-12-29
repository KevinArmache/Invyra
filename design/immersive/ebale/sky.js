import { Color, DoubleSide, IcosahedronGeometry, Mesh, ShaderMaterial, MathUtils } from "three";

import { AIR, radiance } from "./glsl.js";

const { smoothstep, lerp } = MathUtils;

export function createSky(air, palette) {
  const dusk = {
    zenith: radiance(palette.sky),
    mid: radiance(palette.evening),
    horizon: radiance(palette.horizon),
    sun: radiance(palette.sun),
  };
  // La nuit vient de la couleur de fond ; l'horizon garde une lueur, pour que
  // les arbres se découpent encore.
  const deep = new Color(palette.night);
  const night = {
    zenith: radiance(`#${deep.clone().multiplyScalar(0.7).getHexString()}`),
    mid: radiance(`#${deep.clone().lerp(new Color("#2c5470"), 0.30).getHexString()}`),
    horizon: radiance(`#${deep.clone().lerp(new Color("#4f7f92"), 0.52).getHexString()}`),
  };
  // Une flamme garde sa teinte en s'affaiblissant : c'est une lumière, pas un aplat.
  air.uFlame.value.set(palette.lantern).multiplyScalar(1.75);

  const material = new ShaderMaterial({
    side: DoubleSide, // le reflet retourne l'image, et avec elle le sens des faces
    depthWrite: false,
    uniforms: { ...air },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      ${AIR}
      varying vec3 vWorld;
      void main() {
        vec3 d = normalize(vWorld - cameraPosition);
        d.y = abs(d.y);
        vec3 c = skyLight(d);

        // Nuages effilés, éclairés par-dessous.
        float turn = atan(d.x, -d.z);
        vec2 p = vec2(turn * 3.2 + uTime * 0.004, d.y * 15.0);
        float cloud = noise(p) * 0.55 + noise(p * vec2(2.3, 2.7) + 7.0) * 0.30 + noise(p * vec2(5.1, 6.3)) * 0.15;
        cloud = smoothstep(0.50, 0.86, cloud) * smoothstep(0.012, 0.09, d.y) * (1.0 - smoothstep(0.30, 0.62, d.y));
        float near = pow(max(dot(d, uSun), 0.0), 9.0);
        vec3 lit = mix(uMid * 0.72, uSunColor * 0.42 + uHorizon * 0.75, near * 0.8 + 0.12);
        c = mix(c, lit, cloud * mix(0.62, 0.16, uNight));

        // Le soleil, large et poudreux, mangé par la brume à sa base.
        float away = acos(clamp(dot(d, uSun), -1.0, 1.0));
        float disc = 1.0 - smoothstep(0.0465, 0.0500, away);
        float veil = 0.55 + 0.45 * smoothstep(-0.05, 0.05, d.y - uSun.y);
        c = mix(c, uSunColor * 1.55 * veil + uHorizon * 0.4, disc * (1.0 - cloud * 0.45));

        // Étoiles, presque seulement en hauteur.
        if (uNight > 0.02) {
          vec2 q = vec2(turn * 46.0, d.y * 58.0);
          vec2 cell = floor(q);
          float seed = hash(cell + 3.7);
          vec2 spot = fract(q) - 0.5 - (vec2(hash(cell + 11.0), hash(cell + 23.0)) - 0.5) * 0.7;
          float star = smoothstep(0.085, 0.0, length(spot)) * step(0.80, seed);
          star *= 0.65 + 0.35 * sin(uTime * (0.7 + seed * 2.0) + seed * 60.0);
          c += vec3(0.85, 0.90, 1.0) * star * uNight * smoothstep(0.05, 0.34, d.y) * (0.25 + 1.1 * hash(cell + 41.0));
        }
        gl_FragColor = vec4(finish(c), 1.0);
      }
    `,
  });

  const object = new Mesh(new IcosahedronGeometry(480, 3), material);
  object.frustumCulled = false;
  object.renderOrder = 10; // après les objets : seuls les pixels libres sont calculés

  /** hour : 0 au coucher du soleil, 1 à la nuit. */
  function update(hour, camera) {
    const dark = smoothstep(hour, 0.12, 0.92);
    air.uNight.value = dark;
    air.uZenith.value.lerpColors(dusk.zenith, night.zenith, dark);
    air.uMid.value.lerpColors(dusk.mid, night.mid, smoothstep(hour, 0.1, 0.8));
    air.uHorizon.value.lerpColors(dusk.horizon, night.horizon, smoothstep(hour, 0.2, 1));
    air.uSunColor.value.copy(dusk.sun).multiplyScalar(lerp(1.5, 0, smoothstep(hour, 0.35, 0.95)));
    const height = lerp(0.066, -0.10, smoothstep(hour, 0.05, 0.75));
    air.uSun.value.set(0.035, height, -1).normalize();
    object.position.copy(camera.position);
  }

  return { object, update };
}
