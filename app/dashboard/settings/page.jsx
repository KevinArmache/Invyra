import { redirect } from "next/navigation";
import { KeyRound, Mail, UserRound } from "lucide-react";

import { getCurrentUser } from "@/app/actions/auth";
import { getTranslations } from "@/lib/i18n/server";
import { PageHeader, Panel } from "@/components/shell/primitives";
import ProfileForm from "@/components/settings/ProfileForm";
import PasswordForm from "@/components/settings/PasswordForm";
import EmailPreferencesForm from "@/components/settings/EmailPreferencesForm";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("settings.title") };
}

/** Titre de panneau avec son icône. */
function PanelTitle({ icon: Icon, children }) {
  return (
    <span className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-gold/70" strokeWidth={1.75} />
      {children}
    </span>
  );
}

export default async function SettingsPage() {
  const [user, { t }] = await Promise.all([getCurrentUser(), getTranslations()]);
  if (!user) redirect("/login");

  return (
    <div className="max-w-3xl">
      <PageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />

      <div className="space-y-8">
        <Panel
          delay={80}
          title={<PanelTitle icon={UserRound}>{t("settings.profile_title")}</PanelTitle>}
          description={t("settings.profile_desc")}
        >
          <ProfileForm user={user} />
        </Panel>

        <Panel
          delay={160}
          title={<PanelTitle icon={KeyRound}>{t("settings.password_title")}</PanelTitle>}
          description={t("settings.password_desc")}
        >
          <PasswordForm />
        </Panel>

        <Panel
          delay={240}
          title={<PanelTitle icon={Mail}>{t("settings.emails_title")}</PanelTitle>}
          description={t("settings.emails_desc")}
        >
          <EmailPreferencesForm marketingEmails={user.marketingEmails} />
        </Panel>
      </div>
    </div>
  );
}
