"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleHelp, Loader2, TriangleAlert, Undo2, X } from "lucide-react";

import SeatStepper from "@/components/common/SeatStepper";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useTimeZone } from "@/hooks/useTimeZone";
import { PALETTE } from "@/lib/brand/palette";
import { answerOf } from "@/lib/guests/answers";
import { useTranslation } from "@/lib/i18n/Context";
import { clockLabel } from "@/lib/invitation/dates";
import { MAX_SEATS } from "@/lib/tickets";

const AUTO_NEXT_MS = 3500;

/** La couleur remplit l'écran : elle se lit du coin de l'œil, à bout de bras. */
const TONES = {
  ok: { icon: Check, color: PALETTE.positive },
  already: { icon: TriangleAlert, color: PALETTE.caution },
  not_confirmed: { icon: CircleHelp, color: PALETTE.caution },
  unknown: { icon: X, color: PALETTE.negative },
};

/**
 * Résultat d'une entrée, en plein écran : vert, l'invité entre ; orange, déjà
 * entré ou présence non confirmée (l'agent décide) ; rouge, billet inconnu. Un
 * résultat vert passe tout seul au suivant, sauf si l'agent y touche.
 *
 * @param {{ status: "ok"|"already"|"not_confirmed"|"unknown", guest?: object } | null} props.result
 */
export default function ResultScreen({ result, onNext, ...actions }) {
  // Le contenu reste en place pendant que l'écran se referme.
  const [shown, setShown] = useState(result);
  if (result && result !== shown) setShown(result);
  const main = useRef(null);

  const key = result ? `${result.status}-${result.guest?.id ?? ""}` : null;
  // L'agent a laissé entrer quelqu'un : le bouton principal a changé.
  useEffect(() => {
    if (key) main.current?.focus();
  }, [key]);

  return (
    <Dialog open={result !== null} onOpenChange={(open) => !open && onNext()}>
      <DialogContent
        showCloseButton={false}
        showOverlay={false}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
        className="paper top-0 left-0 h-dvh max-h-none max-w-none translate-x-0 translate-y-0 gap-0 rounded-none border-0 p-0 duration-0 sm:max-w-none sm:p-0"
        style={{ backgroundColor: TONES[shown?.status]?.color }}
      >
        {shown && (
          <Result
            key={`${shown.status}-${shown.guest?.id ?? ""}`}
            result={shown}
            main={main}
            onNext={onNext}
            {...actions}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Result({ result, main, busy, onNext, onAdmit, onUndo, onCount }) {
  const { t, locale } = useTranslation();
  const timeZone = useTimeZone();
  const r = (key) => t(`checkin.result.${key}`);
  const { status, guest } = result;
  const { icon: Icon } = TONES[status];
  const entered = status === "ok" || status === "already";
  const [auto, setAuto] = useState(status === "ok");

  useEffect(() => {
    if (!auto) return;
    const timer = setTimeout(onNext, AUTO_NEXT_MS);
    return () => clearTimeout(timer);
  }, [auto, onNext]);

  const description = {
    ok: () => (guest.seats > 1 ? r("seats").replace("{count}", String(guest.seats)) : ""),
    already: () =>
      r("already_desc").replace("{time}", clockLabel(guest.checkedInAt, locale, timeZone)),
    not_confirmed: () => r(`${answerOf(guest)}_desc`),
    unknown: () => r("unknown_desc"),
  }[status]();

  return (
    <div
      className="flex min-h-full flex-col"
      onPointerDown={() => setAuto(false)}
      onKeyDown={() => setAuto(false)}
    >
      <div aria-hidden="true" className="h-1.5">
        {auto && <AutoNextBar />}
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-6 text-center">
        <Icon className="size-20 text-ink-50" strokeWidth={1.5} aria-hidden="true" />
        <DialogTitle className="display-2 mt-3 pr-0">{r(`${status}_title`)}</DialogTitle>
        {guest && (
          <p className="mt-5 text-3xl leading-tight font-semibold text-balance wrap-break-word text-ink-50">
            {guest.name}
          </p>
        )}
        <DialogDescription className="mt-2.5 text-lg text-pretty text-ink-50 empty:hidden">
          {description}
        </DialogDescription>

        {entered && (
          <div className="mt-7">
            <SeatStepper
              value={guest.checkedInCount ?? guest.people}
              max={MAX_SEATS}
              onChange={onCount}
              disabled={busy}
              label={r("fix_count")}
              lessLabel={t("common.fewer_people")}
              moreLabel={t("common.more_people")}
              className="border-ink-50/50 [&_button]:size-16 [&_output]:min-w-20 [&_output]:text-7xl"
            />
            <p className="mt-2.5 text-ink-50">{r("fix_count")}</p>
          </div>
        )}
      </div>

      <div className="mx-auto grid w-full max-w-md gap-2 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        {status === "not_confirmed" ? (
          <>
            <Button ref={main} className="h-16 text-lg" disabled={busy} onClick={onAdmit}>
              {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
              {r("admit")}
            </Button>
            <Button
              variant="outline"
              className="h-14 border-ink-50/60 text-base hover:border-ink-50 hover:text-ink-50"
              disabled={busy}
              onClick={onNext}
            >
              {r("refuse")}
            </Button>
          </>
        ) : (
          <>
            <Button ref={main} className="h-16 text-lg" disabled={busy} onClick={onNext}>
              {r("next")}
            </Button>
            {entered && (
              <Button
                variant="ghost"
                className="h-12 text-ink-50 hover:bg-ink-50/10"
                disabled={busy}
                onClick={onUndo}
              >
                <Undo2 aria-hidden="true" />
                {r("undo")}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Filet qui se vide pendant le passage automatique au suivant. */
function AutoNextBar() {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setStarted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <span
      className="block h-full origin-left bg-ink-50"
      style={{
        transform: `scaleX(${started ? 0 : 1})`,
        transition: `transform ${AUTO_NEXT_MS}ms linear`,
      }}
    />
  );
}
