"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { setEditorPermission } from "@/app/actions/admin";
import FormSection from "@/components/common/FormSection";
import SwitchRow from "@/components/common/SwitchRow";
import { useAction } from "@/hooks/useAction";
import { PERMISSION_GROUPS } from "@/lib/auth/permissions";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Les droits des éditeurs (voir lib/auth/permissions.js), chacun avec son
 * interrupteur, enregistré aussitôt. L'administrateur les a toujours tous ;
 * ceux qui lui sont réservés ne se confient pas.
 *
 * @param {Record<string, boolean>} props.allowed  droits des éditeurs
 */
export default function EditorPermissions({ allowed: initial }) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.admin.permissions.${key}`);
  const router = useRouter();
  const act = useAction();
  const [allowed, setAllowed] = useState(initial);
  const [saving, setSaving] = useState([]);

  async function toggle(key) {
    const next = !allowed[key];
    const show = (value) => setAllowed((current) => ({ ...current, [key]: value }));

    show(next);
    setSaving((current) => [...current, key]);
    if (await act(() => setEditorPermission(key, next))) {
      toast.success(
        k(next ? "granted" : "revoked").replace("{permission}", k(`items.${key}.label`)),
      );
      // Un retour arrière sur cette page doit montrer le nouveau réglage.
      router.refresh();
    } else {
      show(!next);
    }
    setSaving((current) => current.filter((item) => item !== key));
  }

  return PERMISSION_GROUPS.map((group) => (
    <FormSection key={group.key} title={k(`groups.${group.key}`)}>
      {group.permissions.map(({ key, adminOnly }) =>
        adminOnly ? (
          <div key={key}>
            <p className="text-[0.9375rem] leading-snug text-ink-50">{k(`items.${key}.label`)}</p>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-pretty text-ink-400">
              {k(`items.${key}.desc`)} {k("locked")}
            </p>
          </div>
        ) : (
          <SwitchRow
            key={key}
            label={k(`items.${key}.label`)}
            description={k(`items.${key}.desc`)}
            checked={allowed[key]}
            onToggle={() => toggle(key)}
            disabled={saving.includes(key)}
          />
        ),
      )}
    </FormSection>
  ));
}
