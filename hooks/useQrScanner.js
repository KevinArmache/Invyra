"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Pourquoi la caméra ne s'ouvre pas, d'après le navigateur. */
const REASONS = {
  NotAllowedError: "denied",
  SecurityError: "denied",
  NotReadableError: "busy",
  AbortError: "busy",
};

const release = (stream) => stream.getTracks().forEach((track) => track.stop());

/**
 * Lecture des QR codes à la caméra arrière (qr-scanner, chargé à la demande).
 *
 * La caméra est demandée ici et non par qr-scanner : il essaie six réglages de
 * suite, avec autant de demandes d'autorisation, et ne dit pas pourquoi il
 * échoue.
 *
 * @param {(value: string) => void} onDecode
 * @returns {{
 *   video: React.RefObject<HTMLVideoElement>,  à poser sur la balise <video>
 *   status: "idle"|"starting"|"running"|"denied"|"busy"|"missing"|"insecure",
 *   start: () => Promise<void>,
 *   stop: () => void,
 * }}  denied : autorisation refusée ; busy : prise par une autre application ;
 *   missing : pas de caméra ; insecure : page en http, où le navigateur la refuse
 */
export function useQrScanner(onDecode) {
  const [status, setStatus] = useState("idle");
  const video = useRef(null);
  const scanner = useRef(null);
  const decode = useRef(onDecode);

  useEffect(() => {
    decode.current = onDecode;
  }, [onDecode]);

  const start = useCallback(async () => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setStatus("insecure");
      return;
    }
    setStatus("starting");
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
      });
      const { default: QrScanner } = await import("qr-scanner");
      // La page a été quittée entre-temps.
      if (!video.current) {
        release(stream);
        return;
      }
      video.current.srcObject = stream;
      // Tournée vers la personne qui la tient, l'image se lit en miroir.
      const facing = stream.getVideoTracks()[0]?.getSettings().facingMode;
      video.current.style.transform = facing === "environment" ? "" : "scaleX(-1)";
      scanner.current ??= new QrScanner(video.current, (found) => decode.current(found.data), {
        preferredCamera: "environment",
        maxScansPerSecond: 6,
        highlightScanRegion: false,
        highlightCodeOutline: false,
        returnDetailedScanResult: true,
      });
      await scanner.current.start();
      setStatus("running");
    } catch (error) {
      if (stream) release(stream);
      setStatus(REASONS[error?.name] ?? "missing");
    }
  }, []);

  const stop = useCallback(() => {
    scanner.current?.stop();
    setStatus("idle");
  }, []);

  useEffect(
    () => () => {
      scanner.current?.destroy();
      scanner.current = null;
    },
    [],
  );

  // L'écran reste allumé tant que la caméra tourne. Le navigateur relâche ce
  // verrou quand la page passe derrière une autre : on le redemande au retour.
  const running = status === "running";
  useEffect(() => {
    if (!running || !navigator.wakeLock) return;
    let lock = null;
    let ended = false;
    async function hold() {
      if (document.visibilityState !== "visible") return;
      const next = await navigator.wakeLock.request("screen").catch(() => null);
      if (ended) next?.release().catch(() => {});
      else lock = next;
    }
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", hold);
      lock?.release().catch(() => {});
    };
  }, [running]);

  return { video, status, start, stop };
}
