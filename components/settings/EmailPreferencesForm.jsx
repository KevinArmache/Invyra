"use client";

import { useState } from "react";
import { toast } from "sonner";

import { updateMyEmailPreferences } from "@/app/actions/auth";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Recevoir ou non les nouveautés d'Invyra (e-mails d'annonce envoyés depuis
 * l'administration). Un interrupteur enregistré dès le clic ; les e-mails
 * liés aux événements ne dépendent pas de ce réglage.
 */
export default function EmailPreferencesForm({ marketingEmails }) {
  const { t } = useTranslation();
  const [enabled, setEnabled] = useState(Boolean(marketingEmails));
  const [isPending, setIsPending] = useState(false);

  async function toggle() {
    const next = !enabled;
    setEnabled(next);
    setIsPending(true);
    try {
      await updateMyEmailPreferences(next);
      toast.success(t(next ? "settings.marketing_on" : "settings.marketing_off"));
    } catch (caught) {
      setEnabled(!next);
      toast.error(caught.message || t("common.error"));
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="flex items-start justify-between gap-5 p-5">
      <div className="min-w-0">
        <p id="settings-marketing-label" className="text-sm text-ink-50">
          {t("settings.marketing_label")}
        </p>
        <p id="settings-marketing-desc" className="mt-1 text-xs leading-relaxed text-ink-400">
          {t("settings.marketing_desc")}
        </p>
      </div>

      <Switch
        checked={enabled}
        aria-labelledby="settings-marketing-label"
        aria-describedby="settings-marketing-desc"
        onClick={toggle}
        disabled={isPending}
        className="mt-0.5"
      />
    </div>
  );
}
