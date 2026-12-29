"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, Loader2, Pause, Play, RotateCcw, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { pauseCampaign, retryFailedRecipients, sendCampaignBatch } from "@/app/actions/campaign";
import { CampaignStatus, ProgressBar } from "@/components/admin/emails/CampaignProgress";
import { Panel, StatCard, StatGrid } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { formatCount } from "@/lib/i18n/config";
import { useTranslation } from "@/lib/i18n/Context";

/** Pourquoi l'envoi s'est arrêté ; les anciens envois ont gardé la phrase. */
function stopReason(code, t) {
  const key = `portal.campaigns.stopped.${code}`;
  const text = t(key);
  return text === key ? code : text;
}

/**
 * Pilote de l'envoi : appelle sendCampaignBatch lot après lot tant que la
 * page est ouverte, et affiche l'avancement. Chaque lot ne dure qu'une
 * dizaine de secondes : aucune fonction serveur n'atteint sa durée maximale,
 * et une pause (demandée, ou quota SMTP atteint) laisse l'envoi dans un état
 * propre, prêt à reprendre.
 *
 * @param {boolean} props.autoStart  démarrer dès l'arrivée (juste après le lancement)
 */
export default function CampaignSender({
  campaignId,
  total,
  initialStatus,
  initialCounts,
  initialError,
  autoStart,
}) {
  const { t, locale } = useTranslation();
  const c = (key) => t(`portal.campaigns.${key}`);
  const router = useRouter();
  const act = useAction();

  const [status, setStatus] = useState(initialStatus);
  const [counts, setCounts] = useState(initialCounts);
  const [lastError, setLastError] = useState(initialError);
  const [running, setRunning] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [stalled, setStalled] = useState(false);

  const stopRef = useRef(false);
  const startedRef = useRef(false);

  const done = counts.sent + counts.failed + counts.skipped;
  const finished = status === "sent";

  async function run() {
    if (running) return;
    stopRef.current = false;
    setRunning(true);
    setStalled(false);
    setLastError(null);

    for (;;) {
      const result = await act(() => sendCampaignBatch(campaignId));
      if (!result) break;
      setStatus(result.status);
      setCounts(result.counts);
      setLastError(result.lastError);

      if (result.done) {
        toast.success(c("done"));
        break;
      }
      if (result.paused) break;
      // Rien à prendre, mais pas fini : un autre onglet envoie, ou des
      // destinataires attendent d'être repris (voir STALE_MS).
      if (result.processed === 0) {
        setStalled(true);
        break;
      }
      if (stopRef.current) {
        if (await act(() => pauseCampaign(campaignId))) setStatus("paused");
        break;
      }
    }

    setRunning(false);
    setPausing(false);
    // L'historique des échecs, rendu par le serveur, suit l'envoi.
    router.refresh();
  }

  async function handleRetry() {
    setRetrying(true);
    const result = await act(() => retryFailedRecipients(campaignId));
    if (result?.count > 0) {
      setStatus("paused");
      setCounts((current) => ({
        ...current,
        pending: current.pending + result.count,
        failed: 0,
      }));
    }
    setRetrying(false);
    router.refresh();
  }

  // Juste après le lancement (?start=1) : l'envoi démarre seul, et l'adresse
  // perd son paramètre pour qu'un rechargement ne le relance pas.
  // Le drapeau est posé dans le minuteur, pas dans l'effet : en mode strict,
  // le premier montage est défait (minuteur annulé) puis rejoué.
  useEffect(() => {
    if (!autoStart || initialStatus === "sent") return;
    const timer = setTimeout(() => {
      if (startedRef.current) return;
      startedRef.current = true;
      window.history.replaceState(null, "", `/admin/emails/${campaignId}`);
      run();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Quitter la page pendant un lot : le navigateur demande confirmation.
  useEffect(() => {
    if (!running) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [running]);

  const progress = c("progress_label")
    .replace("{done}", formatCount(done, locale))
    .replace("{total}", formatCount(total, locale));

  let message = null;
  if (running) message = c("sending_now");
  else if (finished) message = c("done");
  else if (lastError) message = stopReason(lastError, t);
  else if (stalled) message = c("stalled");
  else if (done > 0) message = c("paused_msg");

  const MessageIcon = running ? Loader2 : finished ? CircleCheck : lastError ? TriangleAlert : null;
  const tone = finished ? "text-positive" : lastError && !running ? "text-caution" : "text-ink-300";

  return (
    <Panel
      title={c("progress_title")}
      action={<CampaignStatus status={running ? "sending" : status} t={t} />}
    >
      <div className="grid gap-6 p-5 sm:p-6">
        <div>
          <p data-numeric className="mb-2.5 text-ink-100">
            {progress}
          </p>
          <ProgressBar
            sent={counts.sent}
            failed={counts.failed}
            skipped={counts.skipped}
            total={total}
            label={progress}
          />
        </div>

        <StatGrid>
          <StatCard label={c("sent")} value={formatCount(counts.sent, locale)} />
          <StatCard label={c("pending")} value={formatCount(counts.pending + counts.sending, locale)} />
          <StatCard label={c("failed")} value={formatCount(counts.failed, locale)} />
          <StatCard
            label={c("skipped")}
            value={formatCount(counts.skipped, locale)}
            hint={c("skipped_hint")}
          />
        </StatGrid>

        {/* État de l'envoi, annoncé aux lecteurs d'écran. */}
        <p role="status" className={`flex items-start gap-2.5 text-sm leading-relaxed ${tone}`}>
          {MessageIcon && (
            <MessageIcon
              className={`mt-0.5 size-4 shrink-0 ${running ? "animate-spin text-flame" : ""}`}
              aria-hidden="true"
            />
          )}
          {message}
        </p>

        {(!finished || counts.failed > 0) && (
          <div className="flex flex-wrap gap-2.5">
            {running && (
              <Button
                variant="outline"
                disabled={pausing}
                onClick={() => {
                  stopRef.current = true;
                  setPausing(true);
                }}
              >
                {pausing ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Pause aria-hidden="true" />
                )}
                {c(pausing ? "pausing" : "pause")}
              </Button>
            )}
            {!running && !finished && (
              <Button onClick={run} disabled={retrying}>
                <Play aria-hidden="true" />
                {c(done === 0 ? "start" : "resume")}
              </Button>
            )}
            {!running && counts.failed > 0 && (
              <Button variant="outline" onClick={handleRetry} disabled={retrying}>
                {retrying ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCcw aria-hidden="true" />
                )}
                {c("retry_failed")}
              </Button>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}
