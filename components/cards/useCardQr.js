"use client";

import { useEffect, useState } from "react";

import { cardQrSvg } from "@/lib/cards/vcard";

/**
 * QR code de la fiche contact d'une carte de visite (lib/cards/vcard.js),
 * recalculé après une courte pause quand les informations changent : la
 * saisie reste fluide.
 *
 * @param {object | null} card  informations du titulaire (normalizeCard)
 * @param {number} [delay=250]
 * @returns {string | null} le SVG, ou null tant qu'il n'est pas prêt
 */
export function useCardQr(card, delay = 250) {
  const [qr, setQr] = useState(null);
  const key = card ? JSON.stringify(card) : "";

  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    const timer = setTimeout(() => {
      cardQrSvg(JSON.parse(key))
        .then((svg) => {
          if (!cancelled) setQr(svg);
        })
        .catch(() => {
          if (!cancelled) setQr(null);
        });
    }, delay);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, delay]);

  return key ? qr : null;
}
