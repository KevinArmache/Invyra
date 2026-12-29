"use client";

import { useEffect, useRef } from "react";
import { CameraOff, Loader2, ScanLine, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useQrScanner } from "@/hooks/useQrScanner";
import { useTranslation } from "@/lib/i18n/Context";

const BLOCKED = ["denied", "busy", "missing", "insecure"];
/** Un nouvel essai peut suffire. */
const RETRY = ["idle", "starting", "denied", "busy"];

/**
 * La caméra. Elle s'arrête pendant la recherche et reprend au retour.
 *
 * @param {boolean} props.active  l'onglet est ouvert
 * @param {() => void} props.onUnlock  premier geste : le son est permis
 */
export default function ScanPanel({ active, onDecode, onUnlock, onSearch }) {
  const { t } = useTranslation();
  const c = (key) => t(`checkin.${key}`);
  const { video, status, start, stop } = useQrScanner(onDecode);
  const resume = useRef(false);

  useEffect(() => {
    if (!active && status === "running") {
      resume.current = true;
      stop();
    } else if (active && status === "idle" && resume.current) {
      resume.current = false;
      start();
    }
  }, [active, status, start, stop]);

  const running = status === "running";
  const blocked = BLOCKED.includes(status);
  const starting = status === "starting";
  const Icon = blocked ? CameraOff : ScanLine;

  return (
    <div>
      <div className="relative aspect-square w-full overflow-hidden rounded-md border border-ink-600 bg-ink-950 sm:aspect-4/3">
        <video
          ref={video}
          muted
          playsInline
          className={`size-full object-cover transition-opacity duration-300 ${
            running ? "opacity-100" : "opacity-0"
          }`}
        />

        {running ? (
          <Viewfinder hint={c("camera_hint")} />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <Icon
              className={`size-11 ${blocked ? "text-caution" : "text-flame"}`}
              strokeWidth={1.25}
              aria-hidden="true"
            />
            <h2 className="mt-4 text-xl text-ink-50">
              {c(blocked ? "camera_unavailable" : "start_title")}
            </h2>
            <p role={blocked ? "alert" : undefined} className="mt-2 max-w-xs text-sm leading-relaxed text-pretty text-ink-300">
              {c(blocked ? `camera_${status}` : "start_desc")}
            </p>
            <div className="mt-6 grid w-full max-w-64 gap-2.5">
              {RETRY.includes(status) && (
                <Button
                  size="lg"
                  disabled={starting}
                  onClick={() => {
                    onUnlock();
                    start();
                  }}
                >
                  {starting && <Loader2 className="animate-spin" aria-hidden="true" />}
                  {c(starting ? "starting" : "start")}
                </Button>
              )}
              {blocked && (
                <Button variant="outline" size="lg" onClick={onSearch}>
                  <Search aria-hidden="true" />
                  {c("tabs.search")}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {running && (
        <Button variant="ghost" size="sm" onClick={stop} className="mx-auto mt-2 flex">
          {c("stop")}
        </Button>
      )}
    </div>
  );
}

/** Où placer le QR code : quatre angles et le trait du lecteur. */
function Viewfinder({ hint }) {
  const corner = "absolute size-10 border-flame";
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div aria-hidden="true" className="relative aspect-square h-[64%]">
        <span className={`${corner} top-0 left-0 border-t-3 border-l-3`} />
        <span className={`${corner} top-0 right-0 border-t-3 border-r-3`} />
        <span className={`${corner} bottom-0 left-0 border-b-3 border-l-3`} />
        <span className={`${corner} right-0 bottom-0 border-r-3 border-b-3`} />
        <span className="absolute inset-x-3 top-1/2 h-0.5 animate-[ember_1.8s_ease-in-out_infinite] bg-flame" />
      </div>
      <p className="absolute bottom-3 rounded-sm bg-[#070f0d]/80 px-3 py-1.5 text-sm text-white">
        {hint}
      </p>
    </div>
  );
}
