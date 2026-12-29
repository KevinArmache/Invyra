"use client";

import WaitingLotus from "@/components/common/WaitingLotus";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Envoyé aussitôt, pendant que le serveur lit l'invitation (la base peut mettre
 * quelques secondes à se réveiller). La même attente qu'InvitationExperience :
 * l'invité ne voit qu'un seul écran, jamais une page blanche.
 */
export default function InviteLoading() {
  const { t } = useTranslation();
  return (
    <main aria-busy="true">
      <WaitingLotus label={t("common.loading")} className="fixed inset-0 bg-ink-900 text-ink-600" />
    </main>
  );
}
