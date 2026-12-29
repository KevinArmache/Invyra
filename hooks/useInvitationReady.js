"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Quand une invitation est prête à être montrée : document analysé et polices
 * chargées, sans attendre ses photos (READY_SCRIPT, lib/invitation/document.js).
 * À défaut de ce signal, une fois son cadre entièrement chargé.
 *
 * @param {string | undefined} id  l'invitation affichée ; en changer fait attendre de nouveau
 * @returns {[boolean, { iframeRef: object, onLoad: () => void }]}  les seconds,
 *   à donner à InvitationPreview
 */
export function useInvitationReady(id) {
  const iframeRef = useRef(null);
  const [readyId, setReadyId] = useState(null);

  useEffect(() => {
    if (!id) return;
    function handleMessage({ source, data }) {
      if (data?.type !== "INVITATION_READY") return;
      if (source === iframeRef.current?.contentWindow) setReadyId(id);
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [id]);

  return [Boolean(id) && readyId === id, { iframeRef, onLoad: () => setReadyId(id) }];
}
