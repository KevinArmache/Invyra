"use client";

import { useEffect, useState } from "react";

/**
 * Vrai dès que l'élément approche de l'écran, et pour de bon : ce qu'il montre
 * se charge à ce moment-là, puis reste.
 *
 * @param {React.RefObject<Element>} ref
 * @param {string} [margin]  distance d'approche
 */
export function useNear(ref, margin = "300px 0px") {
  const [near, setNear] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: margin },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, margin]);

  return near;
}
