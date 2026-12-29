import { requirePermission } from "@/app/actions/auth";
import {
  getAnnounceableTemplates,
  getAudienceCounts,
  getContactAudience,
  getRecipient,
} from "@/app/actions/campaign";
import CampaignComposer from "@/components/admin/emails/CampaignComposer";
import { BackLink, PageHeader } from "@/components/shell/primitives";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.campaigns.new_title") };
}

/**
 * Rédaction d'un e-mail à l'équipe (à tous ou à une personne) ou aux contacts
 * invités.
 * `?template=<id>` arrive de la galerie (« Annoncer par e-mail ») : le modèle
 * est déjà choisi. `?user=<id>` arrive de la page de l'équipe, et
 * `?audience=contacts` du répertoire des contacts, avec le remerciement déjà
 * écrit.
 */
export default async function NewCampaignPage({ searchParams }) {
  await requirePermission("campaign.send");
  const { template, user, audience } = await searchParams;
  const [templates, audienceCounts, contactAudience, recipient, { t }] = await Promise.all([
    getAnnounceableTemplates(),
    getAudienceCounts(),
    getContactAudience(),
    typeof user === "string" ? getRecipient(user) : null,
    getTranslations(),
  ]);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        back={<BackLink href="/admin/emails">{t("portal.campaigns.back")}</BackLink>}
        title={t("portal.campaigns.new_title")}
        subtitle={t("portal.campaigns.new_subtitle")}
      />
      <CampaignComposer
        templates={templates}
        audienceCounts={audienceCounts}
        contactAudience={contactAudience}
        initialAudience={audience === "contacts" ? "contacts" : "all"}
        initialTemplateId={typeof template === "string" ? template : ""}
        initialRecipient={recipient}
      />
    </div>
  );
}
