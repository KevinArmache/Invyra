"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { useAction } from "@/hooks/useAction";

/**
 * Le lien unique et le lien de la liste, partagés par les panneaux de
 * l'onglet Invités. Chaque action du serveur renvoie leur nouvel état :
 * l'écran le reprend aussitôt, puis la page se relit derrière.
 *
 * @param {object} initial  voir getPublicLink
 */
export function useGuestLink(initial) {
  const router = useRouter();
  const act = useAction();
  const [link, setLink] = useState(initial);
  const [busy, setBusy] = useState(false);

  /** @returns {Promise<object | null>} le nouvel état, ou null après un refus */
  async function run(action, message) {
    setBusy(true);
    const next = await act(action);
    setBusy(false);
    if (!next) return null;
    setLink(next);
    toast.success(message);
    router.refresh();
    return next;
  }

  return { link, busy, run };
}
