"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei/core/Gltf";
import { ImageBitmapLoader, setConsoleFunction } from "three";

import Canvas from "@/components/home/stage/Canvas";
import { createCamera } from "@/components/home/stage/camera";
import { DOORS_MODEL, DOORS_PICTURES, LANTERN_FLAMES, createDoors } from "@/components/home/stage/doors";
import { createFlames } from "@/components/home/stage/flames";
import { HALL_MODEL, TABLE_FLAMES, createHall } from "@/components/home/stage/hall";
import { guestCards, loadScript } from "@/components/home/stage/ink";
import { createInvitation } from "@/components/home/stage/invitation";
import { PAPERS_PICTURES, createPapers } from "@/components/home/stage/papers";
import { NIGHT } from "@/components/home/stage/shaders";
import { stage, watchName } from "@/components/home/stage/store";
import { TABLE } from "@/components/home/stage/track";
import { warmUp, warmed } from "@/components/home/stage/warm";
import { RISEN, WELCOME_MODEL, WELCOME_PICTURES, createWelcome } from "@/components/home/stage/welcome";
import { isUpright } from "@/lib/home/framing";
import { guestName } from "@/lib/home/story";

// React Three Fiber 9 crée encore l'ancienne horloge de three : l'avertissement
// ne regarde que lui.
setConsoleFunction((level, message, ...rest) => {
  if (!message.includes("Clock")) console[level](message, ...rest);
});

/** Pied de la flamme de la table d'accueil, au bout de la mèche. */
const HOST_FLAME = { position: [TABLE[0] + 0.1735, TABLE[1] + 0.0815, TABLE[2] + 0.0885], order: -1, height: 0.035 };

/** Pose un objet dans la salle, une fois prêt, et le met à jour à chaque image. */
function Actor({ actor, order = 0 }) {
  const get = useThree((state) => state.get);
  const place = useRef(null);

  useEffect(() => {
    if (!actor.object) return;
    let alive = true;
    warmUp(actor.object, get()).then(() => {
      if (alive) place.current.visible = true;
    });
    return () => {
      alive = false;
    };
  }, [actor, get]);

  useFrame((state, delta) => actor.update(state, Math.min(delta, 0.1)), order);

  return actor.object ? (
    <group ref={place} visible={false}>
      <primitive object={actor.object} />
    </group>
  ) : null;
}

/** Images décodées hors du fil principal, oubliées en quittant la page. */
function usePictures(urls) {
  useEffect(() => () => useLoader.clear(ImageBitmapLoader, urls), [urls]);
  return useLoader(ImageBitmapLoader, urls);
}

function Welcome({ cards }) {
  const { scene } = useGLTF(WELCOME_MODEL, false, true);
  // Le cadrage du premier affichage choisit les reflets du plateau.
  const [frame] = useState(useThree(({ size }) => (isUpright(size) ? "upright" : "wide")));
  const pictures = usePictures(WELCOME_PICTURES[frame]);
  const actor = useMemo(() => createWelcome(scene, pictures, TABLE), [scene, pictures]);
  const invitation = useMemo(() => createInvitation(cards.invitation, actor.envelope, TABLE), [cards, actor]);

  // Le prénom s'écrit dès que la plume est chargée, puis à chaque frappe.
  useEffect(() => {
    let alive = true;
    const write = () => {
      if (!alive) return;
      const name = guestName(stage.name);
      actor.write(name);
      cards.draw(name);
    };
    loadScript().then(write);
    const stop = watchName(write);
    return () => {
      alive = false;
      stop();
    };
  }, [actor, cards]);

  return (
    <>
      <Actor actor={actor} />
      <Actor actor={invitation} />
    </>
  );
}

function Papers({ cards }) {
  const pictures = usePictures(PAPERS_PICTURES);
  const papers = useMemo(() => createPapers(pictures, cards.place, TABLE), [pictures, cards]);
  return <Actor actor={papers} />;
}

function Hall() {
  const { scene } = useGLTF(HALL_MODEL, false, true);
  const hall = useMemo(() => createHall(scene, { pedestalAt: TABLE }), [scene]);
  const flames = useMemo(() => createFlames(TABLE_FLAMES), []);
  const reflections = useMemo(() => createFlames(TABLE_FLAMES, { mirrored: true }), []);
  return (
    <>
      <Actor actor={hall} />
      <Actor actor={flames} />
      <Actor actor={reflections} />
    </>
  );
}

function Doors() {
  const { scene } = useGLTF(DOORS_MODEL, false, true);
  const pictures = usePictures(DOORS_PICTURES);
  const doors = useMemo(() => createDoors(scene, pictures), [scene, pictures]);
  const flames = useMemo(
    () => createFlames(LANTERN_FLAMES, { visible: () => stage.shown > 2.6 && stage.shown < 4.6 }),
    [],
  );
  return (
    <>
      <Actor actor={doors} />
      <Actor actor={flames} />
    </>
  );
}

function Ready({ onReady }) {
  useEffect(() => {
    let frame = 0;
    let alive = true;
    warmed().then(() => {
      // Deux images dessinées avant de remplacer l'image fixe.
      if (alive) frame = requestAnimationFrame(() => (frame = requestAnimationFrame(onReady)));
    });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
  }, [onReady]);
  return null;
}

const OPTIONS = {
  dpr: [1, 1.75],
  flat: true,
  gl: { antialias: true, alpha: false, powerPreference: "high-performance", stencil: false },
  camera: { fov: 25, near: 0.05, far: 90, position: [0, 1, 14] },
  onCreated(three) {
    three.gl.setClearColor(NIGHT, 1);
    // Pour photographier les scènes : design/3d/stills.mjs.
    if (process.env.NODE_ENV === "development") window.invyraStage = { stage, three };
  },
};

/** La salle : une seule scène, fixe derrière toute la page d'accueil. */
export default function Stage({ onReady, onLost }) {
  const camera = useMemo(() => createCamera(), []);
  const flames = useMemo(() => createFlames([HOST_FLAME], { visible: () => stage.shown < RISEN }), []);
  const cards = useMemo(() => guestCards(), []);

  return (
    <Canvas options={OPTIONS} onLost={onLost}>
      <Actor actor={camera} order={-1} />
      <Suspense fallback={null}>
        <Welcome cards={cards} />
        <Actor actor={flames} />
        <Ready onReady={onReady} />
      </Suspense>
      <Suspense fallback={null}>
        <Hall />
      </Suspense>
      <Suspense fallback={null}>
        <Doors />
      </Suspense>
      <Suspense fallback={null}>
        <Papers cards={cards} />
      </Suspense>
    </Canvas>
  );
}
