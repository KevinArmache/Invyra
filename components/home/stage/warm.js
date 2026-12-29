import { SRGBColorSpace, Texture } from "three";

/** Ce qui se prépare encore. */
const pending = new Set();

/** Laisse passer ce que le navigateur a de plus pressé. */
const idle = () =>
  new Promise((done) => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(done, { timeout: 400 });
    } else {
      setTimeout(done, 40);
    }
  });

function texturesOf(object) {
  const textures = new Set();
  object.traverse(({ material }) => {
    for (const { value } of Object.values(material?.uniforms ?? {})) {
      if (value?.isTexture && !value.isRenderTargetTexture) textures.add(value);
    }
  });
  return textures;
}

/**
 * Prépare un objet avant son entrée en scène : la carte graphique compile ses
 * programmes en parallèle, puis reçoit ses images une par une, quand la page
 * est au calme. Sans cela, le premier instant où il paraît se ferait attendre
 * une demi-seconde, en plein défilement.
 */
export async function warmUp(object, { gl, camera, scene }) {
  const work = (async () => {
    await gl.compileAsync(object, camera, scene);
    for (const texture of texturesOf(object)) {
      await idle();
      gl.initTexture(texture);
    }
  })();
  pending.add(work);
  await work;
  pending.delete(work);
}

/** Tenue quand tout ce qui est en préparation est prêt. */
export const warmed = () => Promise.all(pending);

/**
 * Une image déjà décodée, prête à copier sur la carte graphique, puis rendue à
 * la mémoire. Comme les images d'un fichier glTF, elle garde le sens du
 * fichier : la première ligne est en v = 0.
 */
export function pictureTexture(bitmap, { color = true } = {}) {
  const texture = new Texture(bitmap);
  texture.flipY = false;
  texture.anisotropy = 8;
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.onUpdate = () => bitmap.close();
  texture.needsUpdate = true;
  return texture;
}
