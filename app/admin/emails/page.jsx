import Link from "next/link";
import { Plus } from "lucide-react";

import { requirePermission } from "@/app/actions/auth";
import { getCampaigns } from "@/app/actions/campaign";
import { CampaignProgress, CampaignStatus } from "@/components/admin/emails/CampaignProgress";
import DataTable from "@/components/common/DataTable";
import AreaTabs from "@/components/shell/AreaTabs";
import { EmptyState, PageHeader } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { describeContactFilter } from "@/lib/email/campaign";
import { getTranslations } from "@/lib/i18n/server";
import { dotted } from "@/lib/i18n/typography";
import { recordedDay } from "@/lib/invitation/dates";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.campaigns.title") };
}

/**
 * Historique des e-mails d'annonce, à l'équipe ou aux contacts invités, et
 * point de départ d'un nouvel envoi.
 */
export default async function CampaignsPage() {
  const { permissions } = await requirePermission("campaign.send");
  const [campaigns, { t, locale }] = await Promise.all([getCampaigns(), getTranslations()]);
  const c = (key) => t(`portal.campaigns.${key}`);

  const newButton = (
    <Button asChild size="lg">
      <Link href="/admin/emails/new">
        <Plus aria-hidden="true" />
        {c("new")}
      </Link>
    </Button>
  );

  const subject = (campaign) => (
    <Link
      href={`/admin/emails/${campaign.id}`}
      className="text-[0.9375rem] wrap-break-word text-ink-50 transition-colors hover:text-flame"
    >
      {campaign.subject}
    </Link>
  );
  const status = (campaign) => <CampaignStatus status={campaign.status} t={t} />;
  // Envoi à une personne : son nom. Aux contacts : de quels événements.
  const [toPerson, toContacts] = ["user", "contacts"];
  const audience = (campaign) => {
    const [person] = campaign.recipients;
    return campaign.audience === toPerson && person
      ? person.name || person.email
      : c(`audience_${campaign.audience}`);
  };
  const origin = (campaign) =>
    campaign.audience === toContacts && describeContactFilter(campaign.contactFilter, t);
  const sender = (campaign) => campaign.createdBy?.name || campaign.createdBy?.email || c("no_author");
  const progress = (campaign) => <CampaignProgress campaign={campaign} t={t} locale={locale} />;

  const columns = [
    { key: "subject", label: c("subject"), className: "max-w-80", cell: subject },
    {
      key: "audience",
      label: c("audience"),
      className: "max-w-64",
      cell: (campaign) => (
        <>
          <span className="block truncate text-ink-100">{audience(campaign)}</span>
          {origin(campaign) && (
            <span className="mt-0.5 block truncate text-xs text-ink-400" title={origin(campaign)}>
              {origin(campaign)}
            </span>
          )}
        </>
      ),
    },
    { key: "status", label: c("status"), cell: status },
    { key: "progress", label: c("progress"), className: "w-44", cell: progress },
    {
      key: "date",
      label: c("date"),
      className: "max-w-44",
      cell: (campaign) => (
        <>
          <span className="block whitespace-nowrap text-ink-100">
            {recordedDay(campaign.createdAt, locale)}
          </span>
          <span className="mt-0.5 block truncate text-xs text-ink-400">{sender(campaign)}</span>
        </>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        back={<AreaTabs area="portal.sidebar.contacts" permissions={permissions} />}
        title={c("title")}
        subtitle={c("subtitle")}
        action={campaigns.length > 0 && newButton}
      />
      <div className="surface">
        {campaigns.length === 0 ? (
          <EmptyState title={c("empty_title")} description={c("empty_desc")} action={newButton} />
        ) : (
          <DataTable
            caption={c("history")}
            rows={campaigns}
            columns={columns}
            stacked={(campaign) => (
              <>
                {status(campaign)}
                <p className="mt-2">{subject(campaign)}</p>
                <p className="mt-1 text-ink-300">
                  {dotted([audience(campaign), origin(campaign)])}
                </p>
                <p className="mt-1 text-ink-400">
                  {dotted([recordedDay(campaign.createdAt, locale), sender(campaign)])}
                </p>
                <div className="mt-3.5 max-w-xs">{progress(campaign)}</div>
              </>
            )}
          />
        )}
      </div>
    </>
  );
}
