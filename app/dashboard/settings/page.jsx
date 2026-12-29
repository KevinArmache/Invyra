import { redirect } from "next/navigation";

import { getCurrentUser } from "@/app/actions/auth";
import FormSection from "@/components/common/FormSection";
import EmailPreferencesForm from "@/components/settings/EmailPreferencesForm";
import PasswordForm from "@/components/settings/PasswordForm";
import ProfileForm from "@/components/settings/ProfileForm";
import { PageHeader } from "@/components/shell/primitives";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("settings.title") };
}

export default async function SettingsPage() {
  const [user, { t }] = await Promise.all([getCurrentUser(), getTranslations()]);
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />
      <FormSection title={t("settings.profile_title")} hint={t("settings.profile_desc")}>
        <ProfileForm user={user} />
      </FormSection>
      <FormSection title={t("settings.password_title")} hint={t("settings.password_desc")}>
        <PasswordForm />
      </FormSection>
      <FormSection title={t("settings.emails_title")} hint={t("settings.emails_desc")}>
        <EmailPreferencesForm marketingEmails={user.marketingEmails} />
      </FormSection>
    </div>
  );
}
