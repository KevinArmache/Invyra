import { StatusBadge } from "@/components/shell/primitives";
import { formatCount } from "@/lib/i18n/config";

/**
 * Pièces communes à l'historique des envois (page serveur) et à la page d'un
 * envoi (client) : sans état ni « use client », elles servent aux deux. `t`
 * vient de getTranslations ou de useTranslation.
 */

/** État d'un envoi → repère de StatusBadge. */
const MARKS = { sending: "pending", paused: "draft", sent: "sent" };

export function CampaignStatus({ status, t }) {
  return (
    <StatusBadge
      status={MARKS[status] ?? "draft"}
      label={t(`portal.campaigns.status_${status}`)}
    />
  );
}

/**
 * Part des destinataires déjà traités : les e-mails partis, les échecs, puis
 * les personnes ignorées. Les nombres sont toujours écrits à côté.
 */
export function ProgressBar({ sent, failed = 0, skipped = 0, total, label }) {
  const parts = [
    { key: "sent", value: sent, color: "bg-flame" },
    { key: "failed", value: failed, color: "bg-negative" },
    { key: "skipped", value: skipped, color: "bg-ink-500" },
  ].filter(({ value }) => value > 0);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.min(total, sent + failed + skipped)}
      className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-ink-700"
    >
      {parts.map(({ key, value, color }) => (
        <span
          key={key}
          className={`h-full rounded-full transition-[width] duration-500 ${color}`}
          style={{ width: `${total > 0 ? Math.min(100, (value / total) * 100) : 0}%` }}
        />
      ))}
    </div>
  );
}

/** L'avancement d'un envoi dans l'historique. */
export function CampaignProgress({ campaign, t, locale }) {
  const { sentCount, failedCount, total } = campaign;
  const label = t("portal.campaigns.progress_label")
    .replace("{done}", formatCount(sentCount, locale))
    .replace("{total}", formatCount(total, locale));

  return (
    <span className="block">
      <span className="mb-2 flex justify-between gap-3 text-xs">
        <span data-numeric className="text-ink-100">
          {label}
        </span>
        {failedCount > 0 && (
          <span className="text-negative">
            {t(`portal.campaigns.failed_${failedCount === 1 ? "one" : "other"}`).replace(
              "{count}",
              formatCount(failedCount, locale),
            )}
          </span>
        )}
      </span>
      <ProgressBar sent={sentCount} failed={failedCount} total={total} label={label} />
    </span>
  );
}
