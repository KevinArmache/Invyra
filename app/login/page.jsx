import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getSession } from "@/app/actions/auth";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import Texts from "@/components/common/Texts";
import { getTranslations } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const i18n = await getTranslations();
  return pageMetadata(i18n, {
    title: i18n.t("login.meta_title"),
    description: i18n.t("login.meta_description"),
    path: "/login",
  });
}

export default async function LoginPage() {
  // Un compte suspendu garde son cookie mais n'a plus de session valable : il
  // reste ici au lieu de tourner entre la connexion et le tableau de bord.
  if (await getSession()) redirect("/dashboard");

  const { t } = await getTranslations();

  return (
    <AuthShell title={t("login.title")} subtitle={t("login.subtitle")}>
      {/* useSearchParams impose une frontière Suspense en rendu statique. */}
      <Suspense fallback={<div className="skeleton h-72 w-full" />}>
        <Texts names={["login"]}>
          <LoginForm />
        </Texts>
      </Suspense>
    </AuthShell>
  );
}
