"use client";

import { useRef } from "react";

/**
 * Une bougie à la main : sa lueur suit le pointeur le long des tables. Sur un
 * écran tactile ou sans mouvement, elle reste éteinte.
 */
export default function HandCandle({ children, className = "" }) {
  const area = useRef(null);
  const glow = useRef(null);

  function follow(event) {
    if (event.pointerType !== "mouse") return;
    const { left, top } = area.current.getBoundingClientRect();
    glow.current.style.opacity = "1";
    glow.current.style.translate = `${event.clientX - left}px ${event.clientY - top}px`;
  }

  return (
    <div
      ref={area}
      onPointerMove={follow}
      onPointerLeave={() => {
        glow.current.style.opacity = "0";
      }}
      className={`relative isolate ${className}`}
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-clip motion-reduce:hidden">
        <div
          ref={glow}
          className="size-0 opacity-0 transition-[opacity,translate] duration-500 ease-(--ease-out) will-change-[translate]"
        >
          <div className="lit size-[52rem] -translate-1/2 [--lit-x:50%] [--lit-y:50%]" />
        </div>
      </div>
      {children}
    </div>
  );
}
