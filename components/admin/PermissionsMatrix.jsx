"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Lock } from "lucide-react";
import { toast } from "sonner";

import { setEditorPermission } from "@/app/actions/admin";
import { Panel } from "@/components/shell/primitives";
import { Switch } from "@/components/ui/switch";
import { PERMISSION_GROUPS } from "@/lib/auth/permissions";
import { useTranslation } from "@/lib/i18n/Context";

/** En-tête de colonne, gardé à l'écran pendant qu'on parcourt la liste. */
const HEAD =
  "sticky top-16 z-10 border-b border-border/60 bg-ink-850 py-3 font-normal text-ink-400 lg:top-0";

/**
 * Tous les droits de l'équipe, par rôle (voir lib/auth/permissions.js) :
 * l'administrateur les a toujours tous, ceux des éditeurs se règlent d'un
 * clic, enregistré aussitôt.
 *
 * @param {Record<string, boolean>} props.permissions  droits des éditeurs
 */
export default function PermissionsMatrix({ permissions }) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.admin.permissions.${key}`);
  const router = useRouter();
  const [allowed, setAllowed] = useState(permissions);
  const [saving, setSaving] = useState([]);

  async function toggle(key) {
    const next = !allowed[key];
    const show = (value) => setAllowed((current) => ({ ...current, [key]: value }));

    show(next);
    setSaving((current) => [...current, key]);
    try {
      const result = await setEditorPermission(key, next);
      if (result.error) throw new Error(result.error);
      toast.success(
        k(next ? "granted" : "revoked").replace("{permission}", k(`items.${key}.label`)),
      );
      // Un retour arrière sur cette page doit montrer le nouveau réglage.
      router.refresh();
    } catch {
      show(!next);
      toast.error(t("common.error"));
    } finally {
      setSaving((current) => current.filter((item) => item !== key));
    }
  }

  return (
    <Panel delay={120}>
      <table className="w-full table-fixed border-collapse text-sm">
        <caption className="sr-only">{k("caption")}</caption>
        <thead>
          <tr>
            <th scope="col" className={`${HEAD} rounded-tl-xl px-4 text-left sm:px-5`}>
              {k("col_permission")}
            </th>
            <th scope="col" className={`${HEAD} w-16 px-1 text-center sm:w-36`}>
              <span aria-hidden="true" className="sm:hidden">
                {k("col_admin_short")}
              </span>
              <span className="sr-only sm:not-sr-only">{t("portal.admin.role_admin")}</span>
            </th>
            <th scope="col" className={`${HEAD} w-20 rounded-tr-xl px-1 text-center sm:w-36`}>
              {t("portal.admin.role_editor")}
            </th>
          </tr>
        </thead>

        {PERMISSION_GROUPS.map((group) => (
          <tbody key={group.key} className="border-b border-border/60 last:border-b-0">
            <tr>
              <th scope="rowgroup" colSpan={3} className="px-4 pt-6 pb-2 text-left sm:px-5">
                <span className="eyebrow text-gold/80">{k(`groups.${group.key}`)}</span>
              </th>
            </tr>
            {group.permissions.map(({ key, adminOnly }) => {
              const id = `permission-${key.replace(".", "-")}`;
              return (
                <tr key={key} className="transition-colors duration-300 hover:bg-ink-800/40">
                  <th scope="row" className="px-4 py-3.5 text-left font-normal sm:px-5">
                    <span id={id} className="block text-ink-50">
                      {k(`items.${key}.label`)}
                    </span>
                    <span
                      id={`${id}-desc`}
                      className="mt-1 block max-w-xl text-xs leading-relaxed text-ink-400"
                    >
                      {k(`items.${key}.desc`)}
                    </span>
                  </th>
                  <td className="px-1 py-3.5 text-center">
                    <Check className="mx-auto h-4 w-4 text-gold" strokeWidth={2.5} aria-hidden="true" />
                    <span className="sr-only">{k("always")}</span>
                  </td>
                  <td className="px-1 py-3.5 text-center">
                    {adminOnly ? (
                      <span title={k("locked")}>
                        <Lock className="mx-auto h-4 w-4 text-ink-400" aria-hidden="true" />
                        <span className="sr-only">{k("locked")}</span>
                      </span>
                    ) : (
                      <Switch
                        checked={allowed[key]}
                        onClick={() => toggle(key)}
                        disabled={saving.includes(key)}
                        aria-labelledby={id}
                        aria-describedby={`${id}-desc`}
                        className="align-middle"
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </Panel>
  );
}
