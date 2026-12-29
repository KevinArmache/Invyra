import { requirePermission } from "@/app/actions/auth";
import PricingForm from "@/components/admin/pricing/PricingForm";
import { PageHeader } from "@/components/shell/primitives";
import { getTranslations } from "@/lib/i18n/server";
import { readPricing } from "@/lib/pricing/data";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.admin.pricing.title") };
}

/** Les prix affichés sur le site : invitations en ligne et papier, cartes de visite. */
export default async function PricingPage() {
  await requirePermission("pricing.manage");
  const [pricing, { t }] = await Promise.all([readPricing(), getTranslations()]);
  const k = (key) => t(`portal.admin.pricing.${key}`);

  return (
    <div className="max-w-5xl">
      <PageHeader title={k("title")} subtitle={k("subtitle")} />
      {!pricing.canSave && (
        <p
          role="status"
          className="mb-10 max-w-3xl border-l-2 border-caution pl-4 text-sm leading-relaxed text-pretty text-ink-100"
        >
          {k("not_ready")}
        </p>
      )}
      <PricingForm {...pricing} />
    </div>
  );
}
