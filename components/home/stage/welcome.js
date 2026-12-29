import { Mesh, PlaneGeometry, Vector3 } from "three";

import { liningTexture, nameTexture } from "@/components/home/stage/ink";
import { FLAME, bakedMaterial, paperMaterial } from "@/components/home/stage/shaders";
import { progressOf, span, stage } from "@/components/home/stage/store";
import { pictureTexture } from "@/components/home/stage/warm";

/** À charger avant createWelcome. */
export const WELCOME_MODEL = "/3d/welcome.glb";
/** Les reflets du bois sont cuits pour un point de vue : un plateau par cadrage. */
export const WELCOME_PICTURES = Object.fromEntries(
  [["wide", "table"], ["upright", "table-portrait"]].map(([framing, table]) => [
    framing,
    ["welcome", "welcome-open", table, "table-bare"].map((name) => `/3d/${name}.webp`),
  ]),
);

/** L'enveloppe a quitté la table quand on y revient, une fois la porte passée. */
const CLEARED = 3.4;
/** Vue d'en haut, la table s'efface : il ne reste que le lotus. */
export const RISEN = 6.95;

/** Dimensions de l'enveloppe, comme dans design/3d/welcome.py. */
const WIDTH = 0.19;
const HEIGHT = 0.13;
/** Rabat ouvert, un peu renversé vers l'arrière : la carte passe devant. */
const OPEN = (-194 * Math.PI) / 180;

/** Bombé de l'enveloppe garnie : le prénom suit le papier. */
function bulge(x, y) {
  const u = (2 * x) / WIDTH;
  const v = (2 * y) / HEIGHT - 1;
  return 0.003 * Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v);
}

function nameGeometry() {
  const geometry = new PlaneGeometry(0.128, 0.036, 18, 4);
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i) + 0.0215;
    position.setXYZ(i, x, y, 0.0017 + bulge(x, y));
  }
  geometry.computeVertexNormals();
  return geometry;
}

const point = new Vector3();
const facing = new Vector3();

/** Lumière reçue par le rabat, d'après son inclinaison. */
function lightOn(object) {
  object.updateWorldMatrix(true, false);
  facing.set(0, 0, 1).transformDirection(object.matrixWorld);
  point.set(0, -0.035, 0).applyMatrix4(object.matrixWorld).sub(object.userData.flame);
  const distance = point.length();
  return Math.max(0, -facing.dot(point)) / (distance * distance * distance);
}

/**
 * La table d'accueil : plateau, bougeoir, enveloppe cachetée.
 *
 * La lumière vient des images cuites dans Blender. Seul ce qui bouge (le
 * rabat, le carton, le prénom) est éclairé à chaque image.
 */
export function createWelcome(scene, pictures, position) {
  const [closed, opened, table, bare] = pictures.map((picture) => pictureTexture(picture));
  const flame = new Vector3(...position).add(FLAME);
  const lining = liningTexture();
  const name = nameTexture();

  const materials = {
    table: bakedMaterial(table, { second: bare }),
    set: bakedMaterial(closed),
    body: bakedMaterial(closed, { second: opened }),
    flap: bakedMaterial(closed),
    sealTop: bakedMaterial(closed),
    sealLow: bakedMaterial(closed),
    wick: paperMaterial({ power: 0.002 }),
    inside: paperMaterial({ map: lining, back: lining, power: 0.02, tile: 12 }),
    flapInside: paperMaterial({ map: lining, back: lining, power: 0.05, tile: 24 }),
    name: paperMaterial({ ink: name.texture, transparent: true }),
  };
  for (const material of Object.values(materials)) material.uniforms.flame?.value.copy(flame);
  // Vu par la tranche, le rabat garde un peu de la lumière de la pièce.
  materials.flapInside.uniforms.ambient.value = 0.09;

  const object = scene.clone(true);
  object.position.set(...position);
  object.traverse((child) => {
    if (child.isMesh) child.material = materials[child.name] ?? materials.set;
  });
  // Le prénom est posé sur le papier, il s'incline donc avec l'enveloppe.
  const written = new Mesh(nameGeometry(), materials.name);
  written.renderOrder = 2;
  written.name = "name";
  const stand = object.getObjectByName("stand");
  const envelope = object.getObjectByName("envelope");
  envelope.add(written);

  const hinge = object.getObjectByName("hinge");
  hinge.userData.flame = flame;
  const rest = lightOn(hinge);
  const pinned = hinge.position.z;

  return {
    object,
    envelope,
    /** Trace le prénom sur l'enveloppe. */
    write(value) {
      name.draw(value);
    },
    update() {
      object.visible = stage.shown < RISEN;
      const cleared = stage.shown > CLEARED;
      envelope.visible = !cleared;
      stand.visible = !cleared;
      materials.table.uniforms.blend.value = cleared ? 1 : 0;
      const lift = span(progressOf(1), 0.03, 0.17);
      hinge.rotation.x = OPEN * lift;
      // Le rabat tient au dos : une fois levé, la carte passe devant lui.
      hinge.position.z = pinned - 0.003 * lift;
      const share = lift > 0 ? Math.min(1.6, lightOn(hinge) / rest) : 1;
      // L'invitation posée sur la page prend toute la lumière.
      const aside = span(stage.shown, 1.33, 1.44) - span(stage.shown, 1.7, 1.95);
      const glow = stage.glow * (1 - 0.72 * aside);
      for (const [key, material] of Object.entries(materials)) {
        material.uniforms.glow.value = glow * (key === "flap" || key === "sealTop" ? share : 1);
      }
      // De retour dans la salle éclairée, le bois reçoit aussi sa lumière.
      if (cleared) materials.table.uniforms.glow.value *= 1.7;
      materials.body.uniforms.blend.value = span(lift, 0.05, 0.5);
      materials.name.uniforms.written.value = stage.written;
      // La carte porte le prénom à son tour : la légende se lit à cette place.
      materials.name.uniforms.opacity.value = 1 - aside;
    },
  };
}
