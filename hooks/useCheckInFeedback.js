"use client";

import { useCallback, useRef } from "react";

/** Notes de chaque résultat : [fréquence, retard en secondes]. */
const SOUNDS = {
  ok: { notes: [[880, 0], [1320, 0.09]], length: 0.12 },
  warn: { notes: [[520, 0], [520, 0.17]], length: 0.12 },
  error: { notes: [[196, 0]], length: 0.35 },
};

/**
 * Son et vibration de chaque résultat : à une porte bruyante, l'agent n'a pas
 * toujours les yeux sur l'écran. Le son passe par Web Audio, débloqué au
 * premier geste (« Démarrer la caméra ») : sans geste, iOS le coupe.
 */
export function useCheckInFeedback() {
  const audio = useRef(null);

  const unlock = useCallback(() => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) audio.current ??= new AudioContext();
  }, []);

  /** @param {"ok"|"warn"|"error"} kind */
  const play = useCallback((kind) => {
    navigator.vibrate?.(kind === "ok" ? 80 : [90, 60, 90]);

    const context = audio.current;
    if (!context) return;
    if (context.state === "suspended") context.resume();

    const { notes, length } = SOUNDS[kind];
    for (const [frequency, delay] of notes) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + delay;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.25, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + length + 0.05);
    }
  }, []);

  return { unlock, play };
}
