import {
  Color, DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, PlaneGeometry, RepeatWrapping, RGBAFormat,
  ShaderMaterial, Vector3, WebGLRenderTarget,
} from "three";

import { AIR } from "./glsl.js";

/** Pentes de vaguelettes, en une petite image qui se répète sans couture. */
function ripples(size = 128) {
  const waves = Array.from({ length: 34 }, (_, i) => {
    const turn = i * 2.39996;
    const count = 2 + Math.floor((i / 34) * 13);
    const x = Math.round(Math.cos(turn) * count * 0.7);
    const y = Math.round(Math.sin(turn) * count) || 1;
    return { x, y, phase: i * 1.7, power: 1 / Math.hypot(x, y) ** 0.75 };
  });
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j += 1) {
    for (let i = 0; i < size; i += 1) {
      let a = 0;
      let b = 0;
      for (const { x, y, phase, power } of waves) {
        const slope = Math.cos(((x * i + y * j) / size) * Math.PI * 2 + phase) * power;
        a += (slope * x) / Math.hypot(x, y);
        b += (slope * y) / Math.hypot(x, y);
      }
      data.set([128 + Math.max(-1, Math.min(1, a / 3.4)) * 127, 128 + Math.max(-1, Math.min(1, b / 3.4)) * 127, 0, 255], (j * size + i) * 4);
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * L'eau : la scène est rendue une seconde fois, à l'envers et en petit, puis
 * étirée et brouillée par les vaguelettes.
 */
export function createWater(air, palette) {
  const target = new WebGLRenderTarget(4, 4, { depthBuffer: true, samples: 0 });
  target.texture.generateMipmaps = false;
  const mirrored = new PerspectiveCamera();
  mirrored.matrixAutoUpdate = false;
  mirrored.matrixWorldAutoUpdate = false;

  const material = new ShaderMaterial({
    uniforms: {
      ...air,
      uReflect: { value: target.texture },
      uSlopes: { value: ripples() },
      uDeep: { value: new Color(palette.night) },
      uBoat: { value: new Vector3() }, // place de la proue, cap
      uPace: { value: 0 },
    },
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
      uniform sampler2D uReflect, uSlopes;
      uniform vec3 uDeep, uBoat;
      uniform float uPace;
      varying vec3 vWorld;

      vec3 mirror(vec2 uv) {
        vec3 c = texture2D(uReflect, clamp(uv, 0.002, 0.998)).rgb;
        return c * c;
      }

      void main() {
        vec3 way = vWorld - cameraPosition;
        float dist = length(way);
        vec3 view = way / dist;
        vec2 p = vWorld.xz;
        vec2 slope = (texture2D(uSlopes, p * 0.19 + uTime * vec2(0.010, 0.022)).xy - 0.502) * 0.9
          + (texture2D(uSlopes, p * 0.067 + uTime * vec2(-0.006, 0.009)).yx - 0.502) * 1.2
          + (texture2D(uSlopes, p * 0.61 + uTime * vec2(0.03, -0.02)).xy - 0.502) * 0.5;

        // Le sillage : deux rides qui s'ouvrent depuis la proue.
        vec2 off = p - uBoat.xy;
        float c = cos(uBoat.z), s = sin(uBoat.z);
        vec2 local = vec2(off.x * c + off.y * s, off.x * s - off.y * c); // droite, avant
        float behind = 0.25 - local.y;
        if (behind > 0.0 && behind < 9.0) {
          float arm = 0.10 + behind * 0.40;
          float gap = abs(local.x) - arm;
          float crest = sin(gap * 15.0) * exp(-gap * gap * 7.0) * exp(-behind * 0.24);
          slope += vec2(sign(local.x), 0.5) * crest * (0.22 + uPace * 0.65);
        }

        // Au ras de l'eau, une vague déplace surtout le reflet en hauteur.
        float reach = 1.0 / (1.0 + dist * 0.045);
        vec2 uv = gl_FragCoord.xy / uScreen;
        vec2 push = slope * vec2(0.055, 0.105) * reach;
        vec3 seen = mirror(uv + push * 0.55) * 0.32 + mirror(uv + push) * 0.30
          + mirror(uv + push * 1.5 + vec2(0.0, 0.006)) * 0.22 + mirror(uv + push * 2.1 - vec2(0.0, 0.010)) * 0.16;

        float grazing = pow(1.0 - clamp(-view.y - slope.y * 0.25, 0.0, 1.0), 3.2);
        float force = mix(0.34, 0.96, grazing);
        vec3 deep = 1.0 - exp(-(uDeep * 0.5 + uMid * 0.085 + uZenith * 0.05));
        vec3 color = mix(deep, seen, force);

        // Éclats du soleil sur les crêtes.
        vec3 n = normalize(vec3(-slope.x * 0.35, 1.0, -slope.y * 0.35));
        float glint = pow(max(dot(reflect(view, n), uSun), 0.0), 340.0);
        color += (1.0 - exp(-uSunColor * glint * 0.75));

        // La ligne d'horizon se perd dans la brume.
        vec3 far = 1.0 - exp(-skyLight(normalize(vec3(view.x, 0.012, view.z))));
        color = mix(color, far, smoothstep(70.0, 330.0, dist) * 0.9);
        gl_FragColor = vec4(toScreen(color) + (hash(gl_FragCoord.xy * 0.37 + fract(uTime)) - 0.5) / 200.0, 1.0);
      }
    `,
  });
  const object = new Mesh(new PlaneGeometry(1100, 1100).rotateX(-Math.PI / 2), material);
  object.frustumCulled = false;
  object.renderOrder = 6;

  function resize(width, height) {
    // Le reflet est flou par nature : 480 points de large suffisent.
    const scale = Math.min(0.5, 480 / width);
    target.setSize(Math.max(2, Math.round(width * scale)), Math.max(2, Math.round(height * scale)));
    air.uScreen.value.set(width, height);
  }

  /** Rend le reflet ; à appeler avant l'image finale. */
  function reflect(renderer, scene, camera) {
    object.position.set(camera.position.x, 0, camera.position.z);
    mirrored.projectionMatrix.copy(camera.projectionMatrix);
    mirrored.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    // Même image vue de sous l'eau : on renverse le monde, pas la caméra.
    mirrored.matrix.copy(camera.matrixWorld);
    const e = mirrored.matrix.elements;
    e[1] = -e[1]; e[5] = -e[5]; e[9] = -e[9]; e[13] = -e[13];
    mirrored.matrixWorld.copy(mirrored.matrix);
    mirrored.matrixWorldInverse.copy(mirrored.matrixWorld).invert();

    object.visible = false;
    air.uMirror.value = 1;
    renderer.setRenderTarget(target);
    renderer.render(scene, mirrored);
    renderer.setRenderTarget(null);
    air.uMirror.value = 0;
    object.visible = true;
  }

  return { object, material, resize, reflect, dispose: () => target.dispose() };
}
