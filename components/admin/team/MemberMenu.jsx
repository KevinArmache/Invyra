"use client";

import Link from "next/link";
import {
  Ban,
  CircleCheck,
  EllipsisVertical,
  KeyRound,
  Mail,
  Shield,
  ShieldOff,
  Trash2,
} from "lucide-react";

import { groupOf, memberName } from "@/components/admin/team/Member";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Actions sur le compte d'une autre personne : un administrateur n'agit pas
 * sur le sien.
 *
 * @param {(action: "access"|"promote"|"demote"|"suspend"|"reactivate"|"delete") => void} props.onAction
 */
export default function MemberMenu({ user, disabled, onAction, className = "" }) {
  const { t } = useTranslation();
  const a = (key) => t(`portal.admin.${key}`);
  const isAdmin = user.role === "admin";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={disabled}
          className={className}
          aria-label={a("actions_for").replace("{name}", memberName(user))}
        >
          <EllipsisVertical aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {groupOf(user) === "suspended" ? (
          <DropdownMenuItem onSelect={() => onAction("reactivate")}>
            <CircleCheck aria-hidden="true" />
            {a("reactivate_account")}
          </DropdownMenuItem>
        ) : (
          <>
            <DropdownMenuItem onSelect={() => onAction("access")}>
              <KeyRound aria-hidden="true" />
              {a("renew_access")}
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/admin/emails/new?user=${user.id}`}>
                <Mail aria-hidden="true" />
                {a("send_email")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onAction(isAdmin ? "demote" : "promote")}>
              {isAdmin ? <ShieldOff aria-hidden="true" /> : <Shield aria-hidden="true" />}
              {a(isAdmin ? "demote_editor" : "promote_admin")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onAction("suspend")}>
              <Ban aria-hidden="true" />
              {a("suspend_account")}
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onAction("delete")}>
          <Trash2 aria-hidden="true" />
          {a("delete_forever")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
