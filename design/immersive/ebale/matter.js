import { DoubleSide, Mesh, ShaderMaterial } from "three";

import { AIR } from "./glsl.js";

/** Éclairement rangé comme « 1 » par design/3d/ebale/models.py. */
const MOST = "6.0";

/**
 * Bois, paille, tissu, terre cuite : la couleur, l'ombre et la lumière des
 * lanternes sont dans les sommets. Il ne reste qu'à ajouter le ciel.
 */
export function createMatter(air, { lit = 1 } = {}) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { ...air, uLit: { value: lit } },
    vertexShader: /* glsl */ `
      attribute vec3 tint;
      varying vec3 vWorld, vNormal, vTint, vLocal;
      varying vec2 vUv;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vLocal = position;
        vNormal = mat3(modelMatrix) * normal;
        vTint = tint * tint;
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      ${AIR}
      uniform float uLit;
      varying vec3 vWorld, vNormal, vTint, vLocal;
      varying vec2 vUv;
      void main() {
        if (uMirror > 0.5 && vWorld.y < 0.0) discard;
        vec3 view = normalize(cameraPosition - vWorld);
        vec3 n = normalize(vNormal);
        if (dot(n, view) < 0.0) n = -n;

        float grain = noise(vec2(vUv.y * 61.0, dot(vLocal, vec3(1.7, 0.6, 2.1)) * 2.2));
        vec3 albedo = vTint * (0.80 + 0.40 * grain);

        vec3 sky = mix(uHorizon * 0.30, uZenith + uMid * 0.55, n.y * 0.5 + 0.5) * 0.95;
        sky = mix(vec3(dot(sky, vec3(0.30, 0.55, 0.15))), sky, 0.62);
        float facing = max(dot(n, uSun), 0.0);
        float rim = pow(1.0 - max(dot(n, view), 0.0), 3.0) * max(dot(-view, uSun), 0.0);
        // Le couchant dore le bois, il ne le peint pas en rouge.
        vec3 sun = vec3(uSunColor.r, uSunColor.r * 0.36 + uSunColor.g * 0.6, uSunColor.r * 0.13 + uSunColor.b) * 0.5;
        vec3 light = sky + sun * (facing * 0.85 + rim * 0.55);

        float beat = 0.93 + 0.07 * sin(uTime * 7.1 + sin(uTime * 3.3) * 2.0);
        vec3 warm = uFlame * vUv.x * vUv.x * ${MOST} * uLit * beat;
        // Le bois mouillé près de l'eau est plus sombre.
        albedo *= mix(0.45, 1.0, smoothstep(0.0, 0.22, vWorld.y));
        vec3 color = haze(albedo * (light + warm), vWorld);
        gl_FragColor = vec4(finish(color), 1.0);
      }
    `,
  });
}

/** Pose un modèle de models.glb : la mise à l'échelle du fichier est gardée. */
export function modelMesh({ geometry, matrix }, material) {
  const mesh = new Mesh(geometry, material);
  mesh.matrixAutoUpdate = false;
  mesh.matrix.copy(matrix);
  mesh.frustumCulled = false; // le reflet a sa propre caméra : main.js cache ce qui est loin
  return mesh;
}
