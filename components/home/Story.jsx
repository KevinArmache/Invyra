"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useServerInsertedHTML } from "next/navigation";

import { useStoryRuns } from "@/components/home/useSceneLevel";
import { LEVEL_KEY, LEVEL_SCRIPT, detectLevel } from "@/lib/home/level";

/** La salle en 3D et le défilement : un fichier à part, jamais demandé en images fixes. */
const Theatre = dynamic(() => import("@/components/home/stage/Theatre"), { ssr: false });

/** Ne laisse rien au navigateur à préparer après le premier affichage. */
function whenIdle(run) {
  if (typeof window.requestIdleCallback !== "function") {
    const timer = setTimeout(run, 300);
    return () => clearTimeout(timer);
  }
  const id = window.requestIdleCallback(run, { timeout: 1500 });
  return () => window.cancelIdleCallback(id);
}

/**
 * Le cadre de la page d'accueil. Les scènes sont rendues par le serveur et se
 * lisent sans rien d'autre ; ce composant choisit le niveau avant le premier
 * affichage, puis fait entrer la 3D quand la page est au calme.
 */
export default function Story({ children }) {
  const runs = useStoryRuns();
  const [settled, setSettled] = useState(false);
  const inserted = useRef(false);

  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return <script dangerouslySetInnerHTML={{ __html: LEVEL_SCRIPT }} />;
  });

  // Arrivée depuis une autre page du site : le script d'en-tête n'a pas couru.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.scene ??= detectLevel(LEVEL_KEY);
    window.dispatchEvent(new Event("invyra:scene"));
    return () => delete root.dataset.scene;
  }, []);

  useEffect(() => {
    if (document.readyState === "complete") return whenIdle(() => setSettled(true));
    let cancel = () => {};
    const onLoad = () => {
      cancel = whenIdle(() => setSettled(true));
    };
    window.addEventListener("load", onLoad, { once: true });
    return () => {
      window.removeEventListener("load", onLoad);
      cancel();
    };
  }, []);

  return (
    <div className="relative isolate">
      {runs && settled && <Theatre />}
      {children}
    </div>
  );
}
