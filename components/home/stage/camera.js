import gsap from "gsap";
import { Vector3 } from "three";

import { TRACKS } from "@/components/home/stage/track";
import { span, stage } from "@/components/home/stage/store";
import { isUpright, placePicture } from "@/lib/home/framing";

/** Une étape à plat, pour que GSAP interpole chaque nombre. */
function flat({ eye, look, fov, focus, aperture, shift, rest = 1 }) {
  return {
    ex: eye[0], ey: eye[1], ez: eye[2],
    lx: look[0], ly: look[1], lz: look[2],
    fov, focus, aperture,
    sx: shift[0], sy: shift[1], rest,
  };
}

/** Le trajet entier, comme une seule animation que le défilement parcourt. */
function buildTrack(steps) {
  const view = flat(steps[0]);
  const timeline = gsap.timeline({ paused: true });
  steps.slice(1).forEach((step, index) => {
    const from = step.from ?? steps[index].at;
    timeline.to(view, { ...flat(step), duration: step.at - from, ease: step.ease ?? "sine.inOut" }, from);
  });
  return { view, timeline };
}

/** La caméra suit l'heure du récit (stage.shown, voir story.js). */
export function createCamera() {
  const tracks = {};
  const look = new Vector3();
  const drift = { x: 0, y: 0 };
  const damp = (rate, step) => 1 - Math.exp(-step * rate);

  return {
    object: null,
    update({ camera, clock, size }, step) {
      // La salle se voit aussi derrière les barres du navigateur ; les textes et
      // les photos, eux, tiennent dans l'écran sans elles.
      const { width, height } = size;
      const screen = { width, height: Math.min(height, stage.screen || height) };
      const orientation = isUpright(screen) ? "upright" : "wide";
      tracks[orientation] ??= buildTrack(TRACKS[orientation]);
      const { view, timeline } = tracks[orientation];
      timeline.time(stage.shown);

      // La main du visiteur déplace à peine le point de vue.
      const reach = 0.035 * view.focus;
      drift.x += (stage.pointer.x * reach - drift.x) * damp(3, step);
      drift.y += (stage.pointer.y * reach * 0.5 - drift.y) * damp(3, step);
      camera.position.set(view.ex + drift.x, view.ey + drift.y, view.ez);
      camera.lookAt(look.set(view.lx, view.ly, view.lz));

      // `fov` et `shift` valent dans l'image ; le reste de l'écran la prolonge.
      const picture = placePicture(screen, view.rest, span(stage.shown, 6.7, 7.8));
      camera.fov = (Math.atan((Math.tan((view.fov * Math.PI) / 360) * height) / picture.height) * 360) / Math.PI;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[8] = 1 - (2 * picture.left + picture.width * (1 + view.sx)) / width;
      camera.projectionMatrix.elements[9] = (2 * picture.top + picture.height * (1 - view.sy)) / height - 1;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

      stage.focus = view.focus;
      stage.aperture = view.aperture;
      const t = clock.elapsedTime;
      stage.glow = 1 + 0.035 * Math.sin(t * 6.1) * Math.sin(t * 2.3 + 1) + 0.02 * Math.sin(t * 13.7);
    },
  };
}
