"use client";

import { useState } from "react";
import { toast } from "sonner";

import { updateMyEmailPreferences } from "@/app/actions/auth";
import SwitchRow from "@/components/common/SwitchRow";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Recevoir ou non les nouveautés d'Invyra (e-mails d'annonce envoyés depuis
 * l'administration). Enregistré dès le clic ; les e-mails liés aux événements
 * ne dépendent pas de ce réglage.
 */
export default function EmailPreferencesForm({ marketingEmails }) {
  const { t } = useTranslation();
  const act = useAction();
  const [enabled, setEnabled] = useState(Boolean(marketingEmails));
  const [isPending, setIsPending] = useState(false);

  async function toggle() {
    const next = !enabled;
    setEnabled(next);
    setIsPending(true);
    if (await act(() => updateMyEmailPreferences(next))) {
      toast.success(t(next ? "settings.marketing_on" : "settings.marketing_off"));
    } else {
      setEnabled(!next);
    }
    setIsPending(false);
  }

  return (
    <SwitchRow
      label={t("settings.marketing_label")}
      description={t("settings.marketing_desc")}
      checked={enabled}
      onToggle={toggle}
      disabled={isPending}
    />
  );
}
