import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getSession } from "@/app/actions/auth";
import { getTranslations } from "@/lib/i18n/server";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return {
    title: t("login.meta_title"),
    description: t("login.meta_description"),
    alternates: { canonical: "/login" },
  };
}

export default async function LoginPage() {
  // Un compte suspendu garde son cookie mais n'a plus de session valable : il
  // reste ici au lieu de tourner entre la connexion et le tableau de bord.
  if (await getSession()) redirect("/dashboard");

  const { t } = await getTranslations();

  return (
    <AuthShell
      title={t("login.title")}
      subtitle={t("login.subtitle")}
      tagline={t("login.tagline")}
    >
      {/* useSearchParams impose une frontière Suspense en rendu statique. */}
      <Suspense fallback={<div className="skeleton h-72 w-full" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
