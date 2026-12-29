import {
  AdditiveBlending,
  Group,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  ShaderMaterial,
} from "three";

import { EXPOSE } from "@/components/home/stage/shaders";
import { stage } from "@/components/home/stage/store";
import { DOOR } from "@/components/home/stage/track";
import { pictureTexture } from "@/components/home/stage/warm";

export const DOORS_MODEL = "/3d/doors.glb";
export const DOORS_PICTURES = ["/3d/doors.webp", "/3d/doors-open.webp"];

/** Point de vue des deux rendus, comme dans design/3d/doors.py. */
const EYE = [0, 1.75, 5.6];
const LOOK = [0, 2.28, 0];
const FOV = 62;
const RATIO = 1536 / 1200;
const SWING = (97 * Math.PI) / 180;

/** Flammes des deux lanternes. */
export const LANTERN_FLAMES = [-1, 1].map((side) => ({
  position: [DOOR[0] + side * 2.02, DOOR[1] + 1.99, DOOR[2] + 0.17],
  order: -1,
  height: 0.075,
}));

/**
 * Les rendus de Blender, projetés sur la géométrie depuis leur point de vue.
 * `pose` dit où se trouvait l'objet sur l'image : la peinture d'un vantail le
 * suit quand il tourne, et la lumière de la salle le réchauffe.
 */
function projectedMaterial(closed, open, projector, { leaf }) {
  return new ShaderMaterial({
    defines: leaf ? { LEAF: "" } : {},
    uniforms: {
      closedMap: { value: closed },
      openMap: { value: open },
      pose: { value: new Matrix4() },
      projector: { value: projector },
      opening: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform mat4 pose;
      uniform mat4 projector;
      varying vec4 vSeen;
      void main() {
        vSeen = projector * pose * vec4(position, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D closedMap;
      uniform sampler2D openMap;
      uniform float opening;
      varying vec4 vSeen;
      ${EXPOSE}
      void main() {
        vec2 off = vSeen.xy / vSeen.w;
        vec2 at = off * vec2(0.5, -0.5) + 0.5;
        #ifdef LEAF
          vec3 color = NIGHT + max(texture2D(closedMap, at).rgb - NIGHT, 0.0) * mix(vec3(1.0), vec3(2.6, 1.9, 1.2), opening);
        #else
          vec3 color = mix(texture2D(closedMap, at).rgb, texture2D(openMap, at).rgb, opening);
        #endif
        // Au-delà de l'image, le mur se perd dans la nuit.
        float inside = smoothstep(1.0, 0.82, max(abs(off.x), abs(off.y))) * step(0.0, vSeen.w);
        gl_FragColor = vec4(mix(NIGHT, color, inside), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** La chaleur de la salle dans l'embrasure. */
function hazeMaterial() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { strength: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float strength;
      varying vec2 vUv;
      void main() {
        float glow = smoothstep(1.0, 0.0, length((vUv - vec2(0.5, 0.36)) * vec2(1.5, 1.35)));
        gl_FragColor = vec4(vec3(1.0, 0.70, 0.40) * glow * glow * strength, 1.0);
      }
    `,
  });
}

/** L'entrée : façade et parvis fixes, deux vantaux qui s'ouvrent vers la salle. */
export function createDoors(scene, pictures) {
  const [closed, open] = pictures.map((picture) => pictureTexture(picture));
  const camera = new PerspectiveCamera(FOV, RATIO, 0.1, 50);
  camera.position.set(...EYE);
  camera.lookAt(...LOOK);
  camera.updateMatrixWorld();
  const projector = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

  // Mesurés à part, à l'origine : les poses sont celles des rendus.
  const model = scene.clone(true);
  const materials = [];
  const leaves = [];
  model.updateMatrixWorld(true);
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const leaf = mesh.name.startsWith("leaf");
    const material = projectedMaterial(closed, open, projector, { leaf });
    materials.push(material);
    mesh.material = material;
    material.uniforms.pose.value.copy(mesh.matrixWorld);
    if (leaf) leaves.push({ hinge: model.getObjectByName(`${mesh.name}Hinge`), side: mesh.name === "leafLeft" ? 1 : -1 });
  });

  const haze = new Mesh(new PlaneGeometry(3.4, 4.2), hazeMaterial());
  haze.position.set(0, 1.6, -0.5);
  haze.renderOrder = 6;

  const object = new Group();
  object.position.set(...DOOR);
  object.add(model, haze);

  return {
    object,
    update({ camera: view }) {
      object.visible = stage.shown > 2.6 && stage.shown < 4.6;
      if (!object.visible) return;
      for (const { hinge, side } of leaves) hinge.rotation.y = SWING * side * stage.door;
      for (const material of materials) material.uniforms.opening.value = stage.door;
      // La lueur se voit du dehors, et s'efface quand on passe le seuil.
      const outside = Math.min(1, Math.max(0, (view.position.z - DOOR[2]) / 2.5));
      haze.material.uniforms.strength.value = 0.13 * stage.door * outside;
    },
  };
}
