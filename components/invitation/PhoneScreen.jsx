"use client";

import { useEffect, useRef, useState } from "react";

/** Largeur d'un téléphone : une invitation est composée pour elle. */
const PHONE = 390;

/**
 * Un écran de téléphone réduit à la largeur de son parent, qu'il remplit :
 * l'invitation s'y met en page comme dans la main de l'invité, quelle que soit
 * la taille du cadre.
 */
export default function PhoneScreen({ children, className = "" }) {
  const ref = useRef(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / PHONE));
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`absolute inset-0 overflow-hidden ${className}`}>
      {scale > 0 && (
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{ width: `${100 / scale}%`, height: `${100 / scale}%`, scale }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
