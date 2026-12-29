"use client";

import { useEffect, useState } from "react";

/** Modèles déjà reçus : revenir à l'un d'eux ne le redemande pas. */
const received = new Map();

/**
 * Une invitation de la galerie publique, demandée quand on en a besoin : son
 * code pèse trop pour partir avec la page.
 *
 * @param {string | null | undefined} id  rien n'est chargé tant qu'il est vide
 * @returns {{ id: string, name: string, config: object } | null}
 */
export function usePublicTemplate(id) {
  const [template, setTemplate] = useState(null);

  useEffect(() => {
    if (!id) return;
    const abort = new AbortController();
    async function load() {
      if (!received.has(id)) {
        const response = await fetch(`/api/templates/${id}`, { signal: abort.signal });
        if (!response.ok) return;
        received.set(id, await response.json());
      }
      setTemplate(received.get(id));
    }
    // Sans réseau, la page garde ce qu'elle montre à la place.
    load().catch(() => {});
    return () => abort.abort();
  }, [id]);

  return template?.id === id ? template : null;
}
