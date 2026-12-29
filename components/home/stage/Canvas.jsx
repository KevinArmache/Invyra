"use client";

import { Component, useEffect, useRef, useState } from "react";
import { createRoot, extend } from "@react-three/fiber";
import { Group } from "three";

// Le seul élément de three écrit en JSX dans la scène. Le `Canvas` de React
// Three Fiber les déclare tous, et ferait télécharger la bibliothèque entière.
extend({ Group });

/** Si un objet de la scène échoue, la page continue sans elle. */
export class Guard extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onLost();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * La toile où React Three Fiber dessine la salle. Elle remplit son parent et
 * suit sa taille.
 *
 * @param {object} props.options     réglages de React Three Fiber, constants
 * @param {() => void} props.onLost  la carte graphique refuse la scène, ou la
 *   perd en route (veille, mémoire)
 */
export default function Canvas({ options, onLost, children }) {
  const holder = useRef(null);
  const [root, setRoot] = useState(null);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.className = "block";
    canvas.addEventListener("webglcontextlost", onLost);
    const box = holder.current;
    box.append(canvas);

    const created = createRoot(canvas);
    const fit = () => {
      const { width, height } = box.getBoundingClientRect();
      return created.configure({ ...options, size: { width, height, top: 0, left: 0 } });
    };
    let alive = true;
    fit().then(() => alive && setRoot(created), onLost);
    const observer = new ResizeObserver(() => fit().catch(() => {}));
    observer.observe(box);

    return () => {
      alive = false;
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      created.unmount();
      canvas.remove();
    };
  }, [options, onLost]);

  useEffect(() => {
    root?.render(<Guard onLost={onLost}>{children}</Guard>);
  }, [root, onLost, children]);

  return <div ref={holder} className="size-full overflow-hidden" />;
}
