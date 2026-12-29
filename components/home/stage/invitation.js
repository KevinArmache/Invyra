import { Matrix4, Mesh, PlaneGeometry, Quaternion, Vector3 } from "three";

import { FLAME, paperMaterial } from "@/components/home/stage/shaders";
import { progressOf, span, stage } from "@/components/home/stage/store";

/** Le carton glissé dans l'enveloppe, debout : largeur et hauteur en mètres. */
const WIDTH = 0.118;
const HEIGHT = 0.178;

const LYING = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 2);

/**
 * L'invitation : couchée dans l'enveloppe, elle en sort, se redresse et vient
 * se poser exactement sur le cadre de la page (`stage.frame`), où la vraie
 * invitation prend le relais.
 */
export function createInvitation(texture, envelope, position) {
  const material = paperMaterial({ map: texture });
  material.uniforms.flame.value.set(...position).add(FLAME);
  material.uniforms.air.value.set(1, 0.9, 0.74);
  const object = new Mesh(new PlaneGeometry(WIDTH, HEIGHT), material);
  object.frustumCulled = false;

  const from = { position: new Vector3(), quaternion: new Quaternion() };
  const to = new Vector3();
  const unit = new Vector3();
  const matrix = new Matrix4();

  /** Point de la salle où le carton recouvre le cadre, face à la caméra. */
  function landing(camera, size) {
    const frame = stage.frame;
    const p = camera.projectionMatrix.elements;
    const box = frame ?? { x: size.width * 0.56, y: size.height * 0.16, width: size.height * 0.45, height: size.height * 0.68 };
    const distance = (HEIGHT * p[5] * size.height) / (2 * box.height);
    const x = ((box.x + box.width / 2) / size.width) * 2 - 1;
    const y = 1 - ((box.y + box.height / 2) / size.height) * 2;
    return to
      .set(((x + p[8]) * distance) / p[0], ((y + p[9]) * distance) / p[5], -distance)
      .applyMatrix4(camera.matrixWorld);
  }

  return {
    object,
    update({ camera, size }) {
      const progress = progressOf(1);
      object.visible = progress > 0.02 && progress < 0.5;
      if (!object.visible) return;
      const out = span(progress, 0.14, 0.27);
      const fly = span(progress, 0.24, 0.38);
      envelope.updateWorldMatrix(true, false);
      matrix.copy(envelope.matrixWorld).decompose(from.position, from.quaternion, unit);
      // Entre le dos et les pans tant qu'elle y est, puis devant le rabat.
      from.position.set(0, 0.0625 + 0.142 * out, 0.0001 + 0.012 * span(out, 0.7, 1)).applyMatrix4(matrix);
      from.quaternion.multiply(LYING);
      camera.updateMatrixWorld();
      object.position.copy(from.position).lerp(landing(camera, size), fly);
      object.quaternion.copy(from.quaternion).slerp(camera.quaternion, fly);
      // Près de la page, le papier se montre en pleine lumière.
      material.uniforms.ambient.value = 0.02 + 1.6 * fly;
      // Dans l'enveloppe, elle est à l'ombre : l'ouverture se découpe dessus.
      material.uniforms.glow.value = stage.glow * (0.62 + 0.38 * out);
    },
  };
}
