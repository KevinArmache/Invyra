"use client";

import InitialAvatar from "@/components/common/InitialAvatar";
import { StatusBadge } from "@/components/shell/primitives";
import { useTranslation } from "@/lib/i18n/Context";

export const memberName = (user) => user.name || user.email;

/** Un compte sans rôle dans l'équipe n'a pas plus d'accès qu'un compte suspendu. */
export function groupOf(user) {
  if (user.suspended) return "suspended";
  if (user.role === "admin") return "admins";
  return user.role === "editor" ? "editors" : "suspended";
}

/** L'initiale, le nom et l'adresse d'une personne. */
export function MemberIdentity({ user, isSelf = false }) {
  const { t } = useTranslation();
  return (
    <span className="flex min-w-0 items-center gap-3.5">
      <InitialAvatar name={memberName(user)} />
      <span className="min-w-0">
        <span className="block truncate text-[0.9375rem] text-ink-50">
          {memberName(user)}
          {isSelf && <span className="text-sm text-ink-400"> ({t("portal.admin.you")})</span>}
        </span>
        {user.name && <span className="block truncate text-xs text-ink-400">{user.email}</span>}
      </span>
    </span>
  );
}

export function MemberStatus({ user }) {
  const { t } = useTranslation();
  if (groupOf(user) === "suspended") {
    return <StatusBadge status="archived" label={t("portal.admin.suspended")} />;
  }
  return user.pending ? (
    <StatusBadge status="pending" label={t("portal.admin.pending")} />
  ) : (
    <StatusBadge status="active" label={t("portal.admin.active")} />
  );
}
