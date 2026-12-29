"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Guard } from "@/components/home/stage/Canvas";
import Stage from "@/components/home/stage/Stage";
import { span, stage, watchStory } from "@/components/home/stage/store";
import { startStory } from "@/components/home/stage/story";

/** Rend la place aux images fixes. */
const showStills = () => delete document.documentElement.dataset.stage;

/** Mesure l'écran sans les barres du navigateur : les textes s'y tiennent. */
function Gauge() {
  const gauge = useRef(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => (stage.screen = entry.contentRect.height));
    observer.observe(gauge.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={gauge} className="absolute top-0 h-svh w-px" />;
}

/** Le voile sous les textes : il se lève pour le lotus, au centre de l'écran. */
function Veil() {
  const veil = useRef(null);
  useEffect(
    () =>
      watchStory((shown) => {
        // Une dernière image peut arriver quand la salle se retire déjà.
        if (shown === null || !veil.current) return;
        const opacity = (0.55 + 0.45 * span(shown, 1.6, 2)) * (1 - span(shown, 5.6, 6));
        veil.current.style.opacity = opacity.toFixed(2);
      }),
    [],
  );
  return <div ref={veil} className="veil absolute inset-0" />;
}

/** La salle, fixe derrière la page, et le récit qui la fait avancer. */
export default function Theatre() {
  const [shown, setShown] = useState(false);
  const [lost, setLost] = useState(false);

  useEffect(() => startStory(), []);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const move = (event) => {
      stage.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      stage.pointer.y = 1 - (event.clientY / window.innerHeight) * 2;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useEffect(() => showStills, []);

  const onReady = useCallback(() => {
    document.documentElement.dataset.stage = "ready";
    setShown(true);
  }, []);

  // Sans la 3D, le récit continue sur les images fixes.
  const onLost = useCallback(() => {
    showStills();
    setLost(true);
  }, []);

  if (lost) return null;

  return (
    <Guard onLost={onLost}>
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh transition-opacity duration-500 ${
          shown ? "opacity-100" : "opacity-0"
        }`}
      >
        <Gauge />
        <Stage onReady={onReady} onLost={onLost} />
        <Veil />
      </div>
    </Guard>
  );
}
