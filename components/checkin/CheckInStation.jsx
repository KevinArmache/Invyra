"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ScanLine, Search } from "lucide-react";
import { toast } from "sonner";

import {
  checkInGuest,
  getCheckInState,
  scanTicket,
  setCheckInCount,
  undoCheckIn,
} from "@/app/actions/checkin";
import ArrivalsCounter from "@/components/checkin/ArrivalsCounter";
import ManualCode from "@/components/checkin/ManualCode";
import RecentArrivals from "@/components/checkin/RecentArrivals";
import ResultScreen from "@/components/checkin/ResultScreen";
import ScanPanel from "@/components/checkin/ScanPanel";
import SearchPanel from "@/components/checkin/SearchPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAction } from "@/hooks/useAction";
import { useCheckInFeedback } from "@/hooks/useCheckInFeedback";
import { useTranslation } from "@/lib/i18n/Context";

const REFRESH_MS = 20_000;
/** Un billet resté devant la caméra ne compte qu'une fois : il doit en sortir. */
const SAME_CODE_GAP = 4000;
/** Sauf après un échec : resté devant la caméra, il est relu au bout de ce délai. */
const RETRY_MS = 2000;

const SOUNDS = { ok: "ok", already: "warn", not_confirmed: "warn", unknown: "error" };

const tabClasses =
  "h-15 flex-1 justify-center rounded-md border border-ink-600 py-0 text-base text-ink-100 after:hidden data-[state=active]:border-metal data-[state=active]:bg-ink-800 data-[state=active]:[&_svg]:text-flame [&_svg:not([class*='size-'])]:size-5";

/**
 * Écran de l'équipe d'accueil, pensé pour un téléphone tenu d'une main à la
 * porte : tout se touche dans le bas de l'écran.
 *
 * - « Scanner » : la caméra lit le QR code du billet ; un code se tape aussi à
 *   la main.
 * - « Rechercher » : par nom, pour l'invité sans téléphone ou au billet
 *   illisible.
 *
 * Chaque résultat occupe tout l'écran, avec un son et une vibration
 * (ResultScreen). Plusieurs agents scannent en même temps : les compteurs se
 * rafraîchissent toutes les 20 s et après chaque entrée.
 */
export default function CheckInStation({ token, initialState }) {
  const { t } = useTranslation();
  const c = (key) => t(`checkin.${key}`);
  const act = useAction();
  const { unlock, play } = useCheckInFeedback();
  const [state, setState] = useState(initialState);
  const [replaced, setReplaced] = useState(false);
  const [tab, setTab] = useState("scan");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  // Change à chaque résultat refermé : la recherche se relance, à jour.
  const [version, setVersion] = useState(0);
  const locked = useRef(false);
  const lastCode = useRef({ value: "", at: 0, retryAt: Infinity });

  const refresh = useCallback(async () => {
    try {
      const next = await getCheckInState(token);
      if (next) setState(next);
      else setReplaced(true);
    } catch {
      // On garde les compteurs affichés : le prochain tour réessaiera.
    }
  }, [token]);

  useEffect(() => {
    const timer = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh]);

  function show(outcome) {
    setResult(outcome);
    play(SOUNDS[outcome.status]);
    refresh();
  }

  /**
   * Un invité à la fois : la caméra attend que le résultat soit refermé.
   *
   * @returns {Promise<boolean>}  faux si le serveur n'a pas répondu
   */
  async function admit(work) {
    if (locked.current) return false;
    locked.current = true;
    setBusy(true);
    const outcome = await act(work);
    setBusy(false);
    if (outcome) show(outcome);
    else locked.current = false;
    return Boolean(outcome);
  }

  /** Appelé plusieurs fois par seconde tant que le billet est dans le cadre. */
  async function handleScan(raw) {
    const value = String(raw ?? "").trim();
    if (!value || locked.current) return;
    const now = Date.now();
    const { value: last, at, retryAt } = lastCode.current;
    const still = value === last && now - at < SAME_CODE_GAP && now < retryAt;
    lastCode.current = { value, at: now, retryAt: still ? retryAt : Infinity };
    if (still) return;
    if (!(await admit(() => scanTicket(token, value)))) {
      lastCode.current.retryAt = Date.now() + RETRY_MS;
    }
  }

  function handleTyped(raw) {
    const value = raw.trim();
    lastCode.current = { value, at: Date.now(), retryAt: Infinity };
    return admit(() => scanTicket(token, value));
  }

  /** Invité choisi dans la recherche : un cas douteux revient à l'agent. */
  function handleGuest(guest) {
    admit(async () => {
      if (guest.checkedInAt) return { status: "already", guest };
      if (guest.rsvpStatus !== "confirmed") return { status: "not_confirmed", guest };
      return checkInGuest(token, guest.id);
    });
  }

  const dismiss = useCallback(() => {
    setResult(null);
    setVersion((value) => value + 1);
    lastCode.current.at = Date.now();
    locked.current = false;
  }, []);

  /** Correction de l'entrée affichée : `done` reçoit la réponse du serveur. */
  async function amend(work, done) {
    setBusy(true);
    const answer = await act(work);
    setBusy(false);
    if (answer) done(answer);
  }

  return (
    <div className="min-h-dvh pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:pb-12">
      <ArrivalsCounter
        event={state.event}
        summary={state.summary}
        warning={replaced && t("errors.checkin_link")}
      />

      <main id="main" className="mx-auto max-w-xl px-5 pt-5 sm:px-0">
        <Tabs value={tab} onValueChange={setTab} className="gap-5">
          {/* Sous le pouce sur téléphone, en haut de page au-delà. */}
          <TabsList className="gap-2.5 overflow-visible border-b-0 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-30 max-sm:border-t max-sm:border-ink-700 max-sm:bg-ink-950 max-sm:px-3 max-sm:pt-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <TabsTrigger value="scan" className={tabClasses}>
              <ScanLine aria-hidden="true" />
              {c("tabs.scan")}
            </TabsTrigger>
            <TabsTrigger value="search" className={tabClasses}>
              <Search aria-hidden="true" />
              {c("tabs.search")}
            </TabsTrigger>
          </TabsList>

          {/* Montés en permanence : la caméra garde sa vidéo, la recherche son
              texte. */}
          <TabsContent value="scan" forceMount className="data-[state=inactive]:hidden">
            <ScanPanel
              active={tab === "scan"}
              onDecode={handleScan}
              onUnlock={unlock}
              onSearch={() => setTab("search")}
            />
            <ManualCode busy={busy} onSubmit={handleTyped} />
            <RecentArrivals guests={state.recent} summary={state.summary} />
          </TabsContent>
          <TabsContent value="search" forceMount className="data-[state=inactive]:hidden">
            <SearchPanel token={token} version={version} disabled={busy} onSelect={handleGuest} />
          </TabsContent>
        </Tabs>
      </main>

      <ResultScreen
        result={result}
        busy={busy}
        onNext={dismiss}
        onAdmit={() => amend(() => checkInGuest(token, result.guest.id), show)}
        onUndo={() =>
          amend(
            () => undoCheckIn(token, result.guest.id),
            () => {
              toast.success(c("result.undone"));
              dismiss();
              refresh();
            },
          )
        }
        onCount={(count) =>
          amend(
            () => setCheckInCount(token, result.guest.id, count),
            ({ guest }) => {
              setResult((current) => current && { ...current, guest });
              refresh();
            },
          )
        }
      />
    </div>
  );
}
