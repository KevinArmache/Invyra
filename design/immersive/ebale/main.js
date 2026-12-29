import {
  Group, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, MathUtils, Scene, Texture, Vector3, Vector4, WebGLRenderer,
} from "three";

import { createBanks } from "./banks.js";
import { createBirds } from "./birds.js";
import { createBoat } from "./boat.js";
import { loadGlb } from "./glb.js";
import { createGlows, FIREFLY, FLOATING, HALO } from "./glows.js";
import { createAir, LAMPS } from "./glsl.js";
import LIGHTS from "./lights.json";
import { createMatter, modelMesh } from "./matter.js";
import { createNames } from "./names.js";
import { createSail, loadPhoto } from "./sail.js";
import { createSky } from "./sky.js";
import { createRiver, createTrack } from "./track.js";
import { createWater } from "./water.js";

const { clamp, lerp, smoothstep } = MathUtils;

/** Bout du ponton, en mètres depuis le milieu du fleuve. */
const DOCK_TIP = 1.35;
/** Finesse de l'image : on descend d'un cran quand le téléphone peine. */
const RATIOS = [1.5, 1.25, 1, 0.8];

async function loadAtlas(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`plantes : ${response.status}`);
  const image = await createImageBitmap(await response.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const texture = new Texture(image);
  texture.flipY = false;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Lance le voyage dans `canvas`.
 *
 * page    : { names: [lignes], family, blocks: { names, sail, stops, gallery, arrival } }
 * palette : { night, sky, evening, horizon, sun, lantern, ivory }
 * onSlow  : le téléphone ne suit pas, même au plus bas ; onLost : carte graphique perdue
 */
export async function start({ canvas, base, page, palette, photo, onSlow, onLost }) {
  // Contexte créé ici : three demande toujours un canvas transparent, et le
  // fond de la page percerait au bord des feuilles.
  const context = canvas.getContext("webgl2", { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: "high-performance" });
  if (!context) throw new Error("WebGL2 indisponible");
  const renderer = new WebGLRenderer({ canvas, context });
  // Les matières encodent elles-mêmes : même programme pour l'image et son reflet.
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.info.autoReset = false;

  const [models, atlas, portrait] = await Promise.all([
    loadGlb(`${base}models.glb.gz`),
    loadAtlas(`${base}plants.webp`),
    photo ? loadPhoto(photo).catch(() => null) : null,
    document.fonts.load(`400 40px ${page.family}`, page.names.join("")).catch(() => null),
  ]);

  const air = createAir();
  const river = createRiver(page.blocks.stops.length);
  const track = createTrack(river, page.blocks);
  const scene = new Scene();
  scene.matrixWorldAutoUpdate = false;

  const sky = createSky(air, palette);
  const water = createWater(air, palette);
  const banks = createBanks(air, river, atlas);
  const boat = createBoat(models, createMatter(air), river);
  const names = createNames(air, river, { lines: page.names, family: page.family, ivory: palette.ivory });
  const sail = createSail(air, river, models, createMatter(air), portrait);
  const birds = createBirds(air);

  const glows = [];
  const lamps = [];
  const glow = (group, position, size, power, kind) => glows.push({ x: position.x, y: position.y, z: position.z, size, power, group, kind }) - 1;

  // Groupe 0 : toujours allumé. Puis un groupe par ponton, le pavillon, la fête, les lucioles.
  const ALWAYS = 0;
  const boatGlow = glow(ALWAYS, new Vector3(), 0.62, 1.0);
  const sailGlows = sail.flames.map((flame) => glow(ALWAYS, flame, 0.4, 0.8));

  const docks = river.docks.map(({ s, side, kind }, i) => {
    const name = `dock${kind}`;
    const matter = createMatter(air, { lit: 0 });
    const object = new Group();
    const spot = river.place(s, side * DOCK_TIP);
    object.position.set(spot.x, 0, spot.z);
    object.rotation.y = -spot.heading;
    object.scale.x = side;
    object.add(modelMesh(models[name], matter));
    object.updateMatrixWorld(true);
    const flame = new Vector3(...LIGHTS[name].flame).applyMatrix4(object.matrixWorld);
    glow(i + 1, flame, 1.05, 1.5);
    for (const candle of LIGHTS[name].candles ?? []) glow(i + 1, new Vector3(...candle).applyMatrix4(object.matrixWorld), 0.22, 0.9);
    const lamp = { position: flame, power: 7, lit: 0 };
    lamps.push(lamp);
    return { s, object, matter, lamp, group: i + 1 };
  });

  const PAVILION = docks.length + 1;
  const PARTY = PAVILION + 1;
  const WILD = PAVILION + 2;
  const pavilion = new Group();
  const pavilionMatter = createMatter(air, { lit: 0 });
  {
    const spot = river.at(river.PAVILION_AT);
    pavilion.position.set(spot.x, 0, spot.z);
    pavilion.rotation.y = -spot.heading;
    pavilion.add(modelMesh(models.pavilion, pavilionMatter));
    pavilion.updateMatrixWorld(true);
    LIGHTS.pavilion.flames.forEach((flame) => glow(PAVILION, new Vector3(...flame).applyMatrix4(pavilion.matrixWorld), 0.8, 1.0));
    // Une lueur d'ensemble, comme une fête vue de loin.
    for (const [x, y, z, size] of [[0, 2.6, -5, 6], [-3.4, 2.4, -4, 4], [3.4, 2.4, -4, 4]]) {
      glow(PAVILION, new Vector3(x, y, z).applyMatrix4(pavilion.matrixWorld), size, 1.1, HALO);
    }
    LIGHTS.pavilion.candles.forEach((candle) => glow(PAVILION, new Vector3(...candle).applyMatrix4(pavilion.matrixWorld), 0.24, 0.8));
  }
  const hall = { position: new Vector3(0, 3.2, -3).applyMatrix4(pavilion.matrixWorld), power: 60, lit: 0 };
  lamps.push(hall);

  // Les lucioles attendent sur les rives, autour de la galerie.
  for (let i = 0; i < 90; i += 1) {
    const a = (i * 0.7548776) % 1;
    const b = (i * 0.5698403) % 1;
    const s = lerp(river.GALLERY_AT - 16, river.PAVILION_AT - 6, a);
    const side = i % 2 ? 1 : -1;
    const spot = river.place(s, side * lerp(1.4, river.width(s) + 1.5, Math.sqrt(b)));
    glow(WILD, new Vector3(spot.x, 0.5 + ((i * 0.3819) % 1) * 3.6, spot.z), 0.13, 0.8, FIREFLY);
  }
  // Une réponse « présent » : des lumières se posent sur l'eau.
  for (let i = 0; i < 80; i += 1) {
    glow(PARTY, new Vector3((((i * 0.7548776) % 1) - 0.5) * 9, 0.13, 0), 0.46, 1.2, FLOATING);
  }
  const quay = river.at(river.PAVILION_AT - 0.6);
  const lights = createGlows(air, glows, WILD + 1, new Vector4(quay.x, quay.z, Math.sin(quay.heading), Math.cos(quay.heading)));
  lights.lit[ALWAYS] = 1;
  lights.lit[WILD] = 1;

  scene.add(boat.object, names.object, sail.object, birds, ...docks.map((dock) => dock.object), pavilion, banks.object, water.object, sky.object, lights.object);

  // L'heure avance avec le voyage : couchant devant les noms, nuit au deuxième ponton.
  const night = river.docks[1]?.s ?? river.docks[0]?.s ?? river.GALLERY_AT;
  function hourAt(s) {
    if (s < river.NAMES_AT) return lerp(0, 0.16, s / river.NAMES_AT);
    if (s < river.SAIL_AT) return lerp(0.16, 0.42, (s - river.NAMES_AT) / (river.SAIL_AT - river.NAMES_AT));
    return lerp(0.42, 1, clamp((s - river.SAIL_AT) / (night - river.SAIL_AT), 0, 1));
  }

  let width = 0;
  let height = 0;
  let level = window.devicePixelRatio >= 1.5 ? 0 : 1;
  function resize(force) {
    const w = canvas.parentElement.clientWidth;
    const h = canvas.parentElement.clientHeight;
    // La barre d'adresse du téléphone va et vient : on ne refait pas l'image.
    if (!force && w === width && Math.abs(h - height) < 120) return;
    width = w;
    height = h;
    const ratio = Math.min(window.devicePixelRatio, RATIOS[level]);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h);
    boat.resize(w, h);
    names.resize(boat.camera);
    water.resize(renderer.domElement.width, renderer.domElement.height);
    track.measure();
  }

  const camera = boat.camera;
  let s = 0;
  let time = 0;
  let pace = 0;
  let party = -1;
  let rising = -1;

  function light(target, key, value) {
    // Une lanterne allumée le reste, même si l'on remonte la page.
    if (value > target[key]) target[key] = value;
  }

  const nearest = [];
  function draw(dt) {
    time += dt;
    air.uTime.value = time;
    const spot = boat.update(s, time, pace);
    sky.update(hourAt(s), camera);
    banks.update(s);
    if (rising >= 0 && rising < 1) {
      rising = Math.min(1, rising + dt / 3.4);
      names.rise(1 - (1 - rising) ** 3);
    }
    names.update(s);
    sail.update(s, time);
    birds.visible = s < river.docks[0]?.s || !docks.length;

    for (const dock of docks) {
      const ahead = dock.s - s;
      if (ahead < 15) light(dock.lamp, "lit", Math.min(1, dock.lamp.lit + dt * 0.9));
      dock.matter.uniforms.uLit.value = dock.lamp.lit;
      lights.lit[dock.group] = dock.lamp.lit;
      dock.object.visible = ahead > -8 && ahead < 80;
    }
    const near = river.PAVILION_AT - s;
    light(hall, "lit", near < 70 ? Math.min(1, hall.lit + dt * 0.45) : near < 110 ? 0.35 : 0);
    pavilionMatter.uniforms.uLit.value = hall.lit;
    lights.lit[PAVILION] = hall.lit;
    pavilion.visible = near < 120;

    if (party >= 0) {
      party += dt;
      lights.party.value = party;
      lights.lit[PARTY] = 1;
    }
    lights.move(boatGlow, boat.lantern);
    sailGlows.forEach((i, k) => lights.move(i, sail.flames[k]));

    // Les lanternes les plus fortes, vues d'ici, éclairent les feuillages.
    nearest.length = 0;
    for (const lamp of lamps) {
      if (lamp.lit > 0) nearest.push([(lamp.lit * lamp.power) / (lamp.position.distanceToSquared(camera.position) + 9), lamp]);
    }
    nearest.sort((a, b) => b[0] - a[0]);
    const slots = air.uLamps.value;
    slots[0].set(boat.lantern.x, boat.lantern.y + 0.5, boat.lantern.z, 0.9 * air.uNight.value);
    for (let i = 1; i < LAMPS; i += 1) {
      const lamp = nearest[i - 1]?.[1];
      if (lamp) slots[i].set(lamp.position.x, lamp.position.y, lamp.position.z, lamp.power * lamp.lit * (0.25 + 0.75 * air.uNight.value));
      else slots[i].set(0, -100, 0, 0);
    }

    const wake = water.material.uniforms;
    wake.uBoat.value.set(spot.x + Math.sin(spot.heading) * 3.7, spot.z - Math.cos(spot.heading) * 3.7, spot.heading);
    wake.uPace.value = pace;

    for (const object of scene.children) if (object.matrixAutoUpdate) object.updateMatrixWorld();
    renderer.info.reset();
    water.reflect(renderer, scene, camera);
    renderer.render(scene, camera);
  }

  let frame = 0;
  let last = 0;
  let running = false;
  let skipped = false;
  let slow = 0;
  let quick = 0;
  let stopped = false;

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const gap = Math.min((now - last) / 1000, 0.1);
    const target = track.read();
    // Rien ne bouge : une image sur deux suffit, le téléphone chauffe moins.
    if (Math.abs(target - s) < 0.02 && party < 0 && (rising < 0 || rising === 1) && !skipped && gap < 0.03) {
      skipped = true;
      return;
    }
    const idle = skipped;
    skipped = false;
    last = now;
    const before = s;
    s += (target - s) * (1 - Math.exp(-gap * 4.5));
    pace = lerp(pace, clamp(Math.abs(s - before) / Math.max(gap, 0.001) / 9, 0, 1), 0.1);
    draw(gap);

    if (idle) return;
    if (gap > 0.027) slow += 1;
    else quick += 1;
    if (slow + quick < 50) return;
    if (slow > 32) {
      if (level < RATIOS.length - 1) {
        level += 1;
        resize(true);
      } else if (gap > 0.045) onSlow?.();
    }
    slow = 0;
    quick = 0;
  }

  function play() {
    if (running || stopped || document.hidden) return;
    running = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function pause() {
    running = false;
    cancelAnimationFrame(frame);
  }

  const onVisibility = () => (document.hidden ? pause() : play());
  const onResize = () => resize(false);
  const onContextLost = (event) => {
    event.preventDefault();
    pause();
    onLost?.();
  };
  const watcher = new ResizeObserver(() => track.measure());

  resize(true);
  s = track.read();
  boat.update(s, 0, 0);
  sky.update(hourAt(s), camera);
  for (const object of scene.children) object.updateMatrixWorld();
  await renderer.compileAsync(scene, camera);
  draw(0);

  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("resize", onResize);
  canvas.addEventListener("webglcontextlost", onContextLost);
  watcher.observe(document.body);

  return {
    play,
    pause,
    river,
    info: renderer.info,
    get level() { return RATIOS[level]; },
    hasPhoto: Boolean(portrait),
    /** Les noms sortent de l'eau. */
    rise() {
      if (rising < 0) rising = 0;
    },
    celebrate() {
      if (party < 0) party = 0;
    },
    /** Une image à un endroit précis du voyage : captures de design/immersive. */
    shot(at, { letters = true, lit = true, seconds = 6 } = {}) {
      pause();
      if (!portrait) sail.hide();
      s = at;
      pace = 0.25;
      time = seconds;
      draw(0);
      if (lit) for (const lamp of lamps) if (lamp !== hall || river.PAVILION_AT - s < 70) lamp.lit = lamp === hall || lamp.position.distanceTo(camera.position) < 60 ? 1 : lamp.lit;
      names.rise(letters === true ? 1 : Number(letters));
      draw(0.001);
    },
    destroy() {
      stopped = true;
      pause();
      watcher.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      water.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
