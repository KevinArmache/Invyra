"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";

const neverChanges = () => () => {};

/**
 * Avec un réseau lent, on écrit dans un champ avant l'arrivée du JavaScript.
 * React laisse ces lettres à l'écran sans les connaître, puis les efface au
 * premier changement : l'invité voit son nom disparaître. Dès que le champ
 * devient actif, ce hook les lui transmet par `onChange`.
 *
 * Déjà posé sur `Input` et `Textarea` (components/ui).
 *
 * @param {{ value?: string | number, onChange?: (event: { target: HTMLElement }) => void }} props
 *   d'un champ piloté par React ; sans `value`, le navigateur garde le texte et
 *   il n'y a rien à rattraper
 * @returns {React.RefObject<HTMLInputElement | HTMLTextAreaElement>}  à poser
 *   en `ref` sur le champ
 */
export function useEarlyTyping({ value, onChange }) {
  const field = useRef(null);
  // Un champ né dans le navigateur n'a pas pu être rempli avant.
  const fromServer = useSyncExternalStore(neverChanges, () => false, () => true);
  const [wasWaiting] = useState(fromServer);

  const catchUp = useEffectEvent(() => {
    const target = field.current;
    // Une zone de texte ne connaît que `\n`.
    const known = String(value ?? "").replace(/\r\n?/g, "\n");
    if (value !== undefined && target.value !== known) {
      onChange?.({ target, currentTarget: target });
    }
  });
  useEffect(() => {
    if (wasWaiting) catchUp();
  }, [wasWaiting]);

  return field;
}
