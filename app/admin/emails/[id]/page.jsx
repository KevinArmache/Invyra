import Link from "next/link";
import { notFound } from "next/navigation";

import { requirePermission } from "@/app/actions/auth";
import { getCampaign } from "@/app/actions/campaign";
import CampaignSender from "@/components/admin/emails/CampaignSender";
import { BackLink, PageHeader, Panel } from "@/components/shell/primitives";
import { describeContactFilter } from "@/lib/email/campaign";
import { getTranslations } from "@/lib/i18n/server";
import { dotted } from "@/lib/i18n/typography";
import { recordedDay } from "@/lib/invitation/dates";

/**
 * Durée maximale des fonctions de cette page, server actions comprises :
 * un lot de sendCampaignBatch (une dizaine d'e-mails) tient largement dedans.
 */
export const maxDuration = 60;

export async function generateMetadata({ params }) {
  const { id } = await params;
  const [campaign, { t }] = await Promise.all([getCampaign(id), getTranslations()]);
  return { title: campaign?.subject ?? t("portal.campaigns.title") };
}

/** Une ligne du récapitulatif : son nom, sa valeur, une précision. */
function Detail({ label, note, children }) {
  return (
    <div className="px-5 py-4 sm:px-6">
      <dt className="text-xs text-ink-400">{label}</dt>
      <dd className="mt-1 text-sm leading-relaxed wrap-break-word text-ink-100">
        {children}
        {note && <span className="mt-0.5 block text-xs text-ink-400">{note}</span>}
      </dd>
    </div>
  );
}

const link = "text-flame transition-colors hover:text-flame-bright";

/**
 * Un envoi : son avancement (et la reprise s'il a été interrompu), son
 * contenu et ses échecs. `?start=1` arrive du formulaire, juste après le
 * lancement : l'envoi démarre seul.
 */
export default async function CampaignPage({ params, searchParams }) {
  await requirePermission("campaign.send");
  const [{ id }, { start }] = await Promise.all([params, searchParams]);
  const [campaign, { t, locale }] = await Promise.all([getCampaign(id), getTranslations()]);
  if (!campaign) notFound();

  const c = (key) => t(`portal.campaigns.${key}`);
  const sender = campaign.createdBy?.name || campaign.createdBy?.email || c("no_author");
  const [person] = campaign.recipients;
  const audienceNote = {
    contacts: () => describeContactFilter(campaign.contactFilter, t),
    user: () => person && dotted([person.name, person.email]),
  }[campaign.audience]?.();

  return (
    <>
      <PageHeader
        back={<BackLink href="/admin/emails">{c("back")}</BackLink>}
        title={campaign.subject}
        subtitle={c("created_by")
          .replace("{name}", sender)
          .replace("{date}", recordedDay(campaign.createdAt, locale, { month: "long" }))}
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
        <div className="grid min-w-0 gap-8">
          <CampaignSender
            campaignId={campaign.id}
            total={campaign.total}
            initialStatus={campaign.status}
            initialCounts={campaign.counts}
            initialError={campaign.lastError}
            autoStart={start === "1"}
          />
          {campaign.failures.length > 0 && (
            <Panel title={c("failures_title")} description={c("failures_desc")}>
              <ul className="divide-y divide-ink-700">
                {campaign.failures.map((failure) => (
                  <li key={failure.id} className="px-5 py-3.5 text-sm sm:px-6">
                    <p className="wrap-break-word text-ink-100">{failure.email}</p>
                    {failure.error && (
                      <p className="mt-1 text-xs leading-relaxed wrap-break-word text-ink-400">
                        {failure.error}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <Panel title={c("content_recap")}>
          <dl className="divide-y divide-ink-700">
            <Detail label={c("audience")} note={audienceNote}>
              {c(`audience_${campaign.audience}`)}
            </Detail>
            {campaign.template && (
              <Detail label={c("template_label")}>
                <Link href={`/templates/${campaign.template.id}`} target="_blank" className={link}>
                  {campaign.template.name}
                </Link>
              </Detail>
            )}
            {campaign.preheader && (
              <Detail label={c("preheader")}>{campaign.preheader}</Detail>
            )}
            <Detail label={c("heading")}>{campaign.heading}</Detail>
            <Detail label={c("message")}>
              <span className="block whitespace-pre-line text-ink-300">{campaign.message}</span>
            </Detail>
            {campaign.ctaLabel && campaign.ctaUrl && (
              <Detail label={c("button_recap")} note={campaign.ctaUrl}>
                <a href={campaign.ctaUrl} target="_blank" rel="noopener noreferrer" className={link}>
                  {campaign.ctaLabel}
                </a>
              </Detail>
            )}
          </dl>
        </Panel>
      </div>
    </>
  );
}
