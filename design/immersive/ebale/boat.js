import { Group, MathUtils, PerspectiveCamera, Vector3 } from "three";

import { modelMesh } from "./matter.js";
import LIGHTS from "./lights.json";

const { clamp, lerp, smoothstep, mapLinear } = MathUtils;

/** Hauteur de l'horizon : un peu sous le milieu, pour laisser le ciel aux textes. */
const HORIZON = 0.14;

/** La pirogue de l'invité et son regard. */
export function createBoat(models, matter, river) {
  const object = new Group();
  object.add(modelMesh(models.prow, matter));
  object.rotation.order = "YXZ";

  const camera = new PerspectiveCamera(60, 1, 0.12, 900);
  camera.rotation.order = "YXZ";
  const eye = new Vector3();
  const lantern = new Vector3();
  let wide = 0; // 0 téléphone tenu droit, 1 écran large

  function resize(width, height) {
    const aspect = width / height;
    wide = clamp(mapLinear(aspect, 0.62, 1.5, 0, 1), 0, 1);
    camera.aspect = aspect;
    camera.fov = aspect < 0.75 ? clamp(mapLinear(aspect, 0.42, 0.75, 63, 56), 56, 64) : clamp(mapLinear(aspect, 0.75, 1.7, 56, 45), 42, 56);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = HORIZON;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  /** Le regard glisse vers le ponton qu'on longe. */
  function turn(s) {
    let yaw = 0;
    for (const dock of river.docks) {
      const d = s - dock.s;
      yaw += dock.side * smoothstep(d, -19, -9) * (1 - smoothstep(d, -4.5, 4));
    }
    return yaw * lerp(0.205, 0.12, wide);
  }

  function update(s, time, pace) {
    const spot = river.at(s);
    const heave = Math.sin(time * 0.9) * 0.018 + Math.sin(time * 1.43 + 1) * 0.010;
    const pitch = Math.sin(time * 0.71 + 0.6) * 0.006 - pace * 0.012;
    const roll = Math.sin(time * 0.57) * 0.012;
    object.position.set(spot.x, heave, spot.z);
    object.rotation.set(pitch, -spot.heading, roll);
    object.updateMatrixWorld();

    eye.set(0, lerp(1.72, 1.55, wide), lerp(0.25, 1.9, wide)).applyMatrix4(object.matrixWorld);
    camera.position.copy(eye);
    // La tête suit la barque à moitié : on reste à l'aise en lisant.
    camera.rotation.set(pitch * 0.4, -spot.heading - turn(s), roll * 0.35);
    camera.updateMatrixWorld();

    lantern.set(...LIGHTS.prow.flame).applyMatrix4(object.matrixWorld);
    return spot;
  }

  return { object, camera, lantern, resize, update };
}
