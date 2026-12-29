import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import ClosedDoor from "@/components/site/ClosedDoor";
import { LostHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return {
    title: t("notfound.meta_title"),
    robots: { index: false, follow: false },
  };
}

/**
 * Adresse inconnue du site public. L'espace connecté a la sienne, dans son menu
 * (app/dashboard/not-found.jsx).
 */
export default async function NotFound() {
  const { t } = await getTranslations();

  return (
    <ClosedDoor header={<LostHeader />} title={t("notfound.title")} text={t("notfound.desc")}>
      <Button asChild size="lg" className="max-sm:w-full">
        <Link href="/">
          <ArrowLeft aria-hidden="true" />
          {t("notfound.home")}
        </Link>
      </Button>
    </ClosedDoor>
  );
}
