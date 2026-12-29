"use client";

import { useSyncExternalStore } from "react";

import { BUSINESS_TIME_ZONE } from "@/lib/site";

const subscribe = () => () => {};
const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const serverTimeZone = () => BUSINESS_TIME_ZONE;

/**
 * Fuseau de l'appareil, pour écrire une heure telle que la personne la lit à
 * sa montre : la RDC en a deux. Le serveur ne le connaît pas ; il écrit
 * l'heure de Kinshasa, et la page la corrige une fois ouverte.
 */
export function useTimeZone() {
  return useSyncExternalStore(subscribe, deviceTimeZone, serverTimeZone);
}
