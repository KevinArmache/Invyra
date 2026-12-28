"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  KeyRound,
  Mail,
  MoreVertical,
  Search,
  Shield,
  Trash2,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import {
  deleteUserAdmin,
  suspendUser,
  updateUserRole,
} from "@/app/actions/admin";
import AccessDialog from "@/components/admin/AccessDialog";
import {
  EmptyState,
  MoreLink,
  Panel,
  StatusBadge,
} from "@/components/shell/primitives";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/lib/i18n/Context";

/** Groupes de la liste, dans l'ordre : l'administration, puis les éditeurs. */
const GROUPS = ["admins", "editors", "suspended"];

/** Un compte sans rôle dans l'équipe n'a pas plus d'accès qu'un compte suspendu. */
function groupOf(user) {
  if (user.suspended) return "suspended";
  if (user.role === "admin") return "admins";
  return user.role === "editor" ? "editors" : "suspended";
}

const displayName = (user) => user.name || user.email;

/** Initiale, nom et adresse. */
function Identity({ user, isSelf }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/25 bg-gold/10 font-display text-sm text-gold"
      >
        {displayName(user).charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0">
        <p className="truncate text-ink-100">
          {displayName(user)}
          {isSelf && (
            <span className="ml-2 text-xs text-ink-400">({t("portal.admin.you")})</span>
          )}
        </p>
        <p className="truncate text-xs text-ink-400">{user.email}</p>
      </div>
    </div>
  );
}

function AccountStatus({ user }) {
  const { t } = useTranslation();
  if (groupOf(user) === "suspended") {
    return <StatusBadge status="declined" label={t("portal.admin.suspended")} />;
  }
  if (user.pending) {
    return <StatusBadge status="pending" label={t("portal.admin.pending")} />;
  }
  return <StatusBadge status="active" label={t("portal.admin.active")} />;
}

/**
 * Actions sur un compte. Un administrateur n'agit pas sur le sien : le menu
 * n'a alors rien à proposer.
 */
function AccountMenu({ user, disabled, onAccess, onDemote, onSuspend, onConfirm }) {
  const { t } = useTranslation();
  const hasAccess = groupOf(user) !== "suspended";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 text-ink-400 hover:text-ink-50"
          disabled={disabled}
          aria-label={t("portal.admin.actions_for").replace("{name}", displayName(user))}
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        {hasAccess ? (
          <>
            <DropdownMenuItem onClick={() => onAccess(user)}>
              <KeyRound className="mr-2 h-4 w-4" />
              {t("portal.admin.renew_access")}
            </DropdownMenuItem>
            {user.role === "admin" ? (
              <DropdownMenuItem onClick={() => onDemote(user)}>
                <Shield className="mr-2 h-4 w-4" />
                {t("portal.admin.demote_editor")}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={() => onConfirm("promote", user)}>
                <Shield className="mr-2 h-4 w-4" />
                {t("portal.admin.promote_admin")}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem asChild>
              <Link href={`/admin/emails/new?user=${user.id}`}>
                <Mail className="mr-2 h-4 w-4" />
                {t("portal.admin.send_email")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onSuspend(user)}>
              <Ban className="mr-2 h-4 w-4" />
              {t("portal.admin.suspend_account")}
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem onClick={() => onConfirm("reactivate", user)}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            {t("portal.admin.reactivate_account")}
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => onConfirm("delete", user)}
          className="text-destructive focus:text-destructive"
        >
          <Trash2 className="mr-2 h-4 w-4" />
          {t("portal.admin.delete_forever")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Comptes de l'équipe : l'administration en haut, les éditeurs en dessous,
 * les comptes suspendus à la fin. Sur grand écran, un tableau ; en dessous,
 * des cartes empilées.
 *
 * @param {Array<object>} props.users      voir getAllUsers
 * @param {string} props.currentUserId
 */
export default function UsersTable({ users, currentUserId }) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [accessFor, setAccessFor] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [isPending, startTransition] = useTransition();

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = needle
      ? users.filter((user) =>
          [user.name, user.email, user.company, user.phone]
            .filter(Boolean)
            .some((value) => value.toLowerCase().includes(needle)),
        )
      : users;
    return GROUPS.map((key) => ({
      key,
      members: matching.filter((user) => groupOf(user) === key),
    })).filter(
      // Sans éditeur, le groupe reste affiché pour inviter à en créer un.
      ({ key, members }) => members.length > 0 || (key === "editors" && !needle),
    );
  }, [users, query]);

  /** Exécute l'action, signale le résultat, puis resynchronise la liste. */
  function run(action, successMessage) {
    startTransition(async () => {
      try {
        const result = await action();
        if (result.error) {
          toast.error(t(`portal.access.errors.${result.error}`));
        } else {
          toast.success(successMessage);
        }
        router.refresh();
      } catch {
        toast.error(t("common.error"));
      }
    });
  }

  function changeRole(user, role) {
    run(
      () => updateUserRole(user.id, role),
      t("portal.admin.role_updated")
        .replace("{name}", displayName(user))
        .replace("{role}", t(`portal.admin.role_${role}`)),
    );
  }

  function handleConfirm() {
    const { kind, user } = confirmation;
    setConfirmation(null);
    if (kind === "promote") changeRole(user, "admin");
    if (kind === "reactivate") {
      run(() => suspendUser(user.id, false), t("portal.admin.account_reactivated"));
    }
    if (kind === "delete") {
      run(() => deleteUserAdmin(user.id), t("portal.admin.account_deleted"));
    }
  }

  // En UTC : le rendu serveur et l'hydratation affichent le même jour.
  function createdDay(date) {
    return new Date(date).toLocaleDateString(locale === "fr" ? "fr-FR" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  const menu = (user) => (
    <AccountMenu
      user={user}
      disabled={user.id === currentUserId || isPending}
      onAccess={setAccessFor}
      onDemote={(target) => changeRole(target, "editor")}
      onSuspend={(target) =>
        run(() => suspendUser(target.id, true), t("portal.admin.account_suspended"))
      }
      onConfirm={(kind, target) => setConfirmation({ kind, user: target })}
    />
  );

  const noEditors = (
    <EmptyState
      icon={UserPlus}
      title={t("portal.admin.no_editors")}
      description={t("portal.admin.no_editors_desc")}
    />
  );

  return (
    <>
      <div
        className="animate-rise relative mb-6 max-w-md"
        style={{ "--rise-delay": "100ms" }}
      >
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("portal.admin.search_members")}
          aria-label={t("portal.admin.search_members")}
          className="pl-9"
        />
      </div>

      {groups.length === 0 ? (
        <Panel delay={180}>
          <EmptyState icon={Search} title={t("common.no_results")} />
        </Panel>
      ) : (
        <div className="space-y-6">
          {groups.map(({ key, members }, groupIndex) => (
            <Panel
              key={key}
              delay={180 + groupIndex * 80}
              title={`${t(`portal.admin.group_${key}`)} (${members.length})`}
              description={t(`portal.admin.group_${key}_desc`)}
              action={
                key === "editors" && (
                  <MoreLink href="/admin/permissions">
                    {t("portal.admin.permissions.set_link")}
                  </MoreLink>
                )
              }
            >
              {members.length === 0 ? (
                noEditors
              ) : (
                <>
                  {/* Mobile et tablette : cartes empilées. */}
                  <ul className="divide-y divide-border/60 lg:hidden">
                    {members.map((user) => (
                      <li key={user.id} className="p-4 sm:p-5">
                        <div className="flex items-start justify-between gap-3">
                          <Identity user={user} isSelf={user.id === currentUserId} />
                          {menu(user)}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-400">
                          <AccountStatus user={user} />
                          <span>
                            {t("portal.admin.events")}{" "}
                            <span data-numeric className="text-ink-100">
                              {user.eventCount}
                            </span>
                          </span>
                          {user.phone && <span data-numeric>{user.phone}</span>}
                          <span>
                            {t("portal.admin.created_on")} {createdDay(user.createdAt)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Grand écran : tableau, aux mêmes colonnes d'un groupe à
                      l'autre. */}
                  <div className="hidden lg:block">
                    <table className="w-full table-fixed border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-border/60 text-left">
                          <th scope="col" className="w-[36%] px-5 py-3 font-normal text-ink-400">
                            {t("portal.admin.user")}
                          </th>
                          <th scope="col" className="w-[18%] px-3 py-3 font-normal text-ink-400">
                            {t("portal.admin.phone")}
                          </th>
                          <th scope="col" className="w-[14%] px-3 py-3 font-normal text-ink-400">
                            {t("portal.admin.status")}
                          </th>
                          <th scope="col" className="w-[12%] px-3 py-3 text-right font-normal text-ink-400">
                            {t("portal.admin.events")}
                          </th>
                          <th scope="col" className="w-[14%] px-3 py-3 font-normal text-ink-400">
                            {t("portal.admin.created_on")}
                          </th>
                          <th scope="col" className="px-5 py-3">
                            <span className="sr-only">{t("portal.admin.actions")}</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {members.map((user) => (
                          <tr
                            key={user.id}
                            className="transition-colors duration-300 hover:bg-ink-800/40"
                          >
                            <th scope="row" className="px-5 py-3.5 text-left font-normal">
                              <Identity user={user} isSelf={user.id === currentUserId} />
                            </th>
                            <td data-numeric className="truncate px-3 py-3.5 text-ink-300">
                              {user.phone}
                            </td>
                            <td className="px-3 py-3.5">
                              <AccountStatus user={user} />
                            </td>
                            <td data-numeric className="px-3 py-3.5 text-right text-ink-100">
                              {user.eventCount}
                            </td>
                            <td className="px-3 py-3.5 whitespace-nowrap text-ink-300">
                              {createdDay(user.createdAt)}
                            </td>
                            <td className="px-5 py-3.5 text-right">{menu(user)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </Panel>
          ))}
        </div>
      )}

      {/* Une seule fenêtre d'accès et un seul dialogue pour toute la liste. */}
      <AccessDialog
        open={Boolean(accessFor)}
        onOpenChange={(open) => !open && setAccessFor(null)}
        user={accessFor}
      />

      <AlertDialog
        open={Boolean(confirmation)}
        onOpenChange={(open) => !open && setConfirmation(null)}
      >
        <AlertDialogContent>
          {confirmation && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {t(`portal.admin.${confirmation.kind}_confirm`).replace(
                    "{name}",
                    displayName(confirmation.user),
                  )}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t(`portal.admin.${confirmation.kind}_body`)}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleConfirm}
                  className={
                    confirmation.kind === "delete"
                      ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      : undefined
                  }
                >
                  {t(
                    {
                      promote: "portal.admin.promote_admin",
                      reactivate: "portal.admin.reactivate_account",
                      delete: "portal.admin.delete_forever",
                    }[confirmation.kind],
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
