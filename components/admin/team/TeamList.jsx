"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { deleteUserAdmin, suspendUser, updateUserRole } from "@/app/actions/admin";
import AccessDialog from "@/components/admin/team/AccessDialog";
import { MemberIdentity, MemberStatus, groupOf, memberName } from "@/components/admin/team/Member";
import MemberMenu from "@/components/admin/team/MemberMenu";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import DataTable from "@/components/common/DataTable";
import SearchField from "@/components/common/SearchField";
import { EmptyState, Panel } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";
import { recordedDay } from "@/lib/invitation/dates";

/** Groupes de la liste, dans l'ordre. */
const GROUPS = ["admins", "editors", "suspended"];

/** Au-delà, une recherche aide à trouver quelqu'un. */
const SEARCH_FROM = 6;

/** Ce qui change les droits de quelqu'un, ou les efface, se confirme. */
const CONFIRMED = {
  promote: "promote_admin",
  reactivate: "reactivate_account",
  delete: "delete_forever",
};

function matches(user, needle) {
  return [user.name, user.email, user.company, user.phone].some((value) =>
    value?.toLowerCase().includes(needle),
  );
}

/**
 * Comptes de l'équipe : les administrateurs, les éditeurs, puis les comptes
 * suspendus, repliés tant qu'on ne les cherche pas.
 *
 * @param {Array<object>} props.users  voir getAllUsers
 * @param {string} props.currentUserId
 */
export default function TeamList({ users, currentUserId }) {
  const { t, locale } = useTranslation();
  const a = (key) => t(`portal.admin.${key}`);
  const router = useRouter();
  const act = useAction();
  const [query, setQuery] = useState("");
  const [showSuspended, setShowSuspended] = useState(false);
  const [accessFor, setAccessFor] = useState(null);
  const [confirming, setConfirming] = useState(null); // { action, user }
  const [isPending, setIsPending] = useState(false);

  const needle = query.trim().toLowerCase();
  const found = needle ? users.filter((user) => matches(user, needle)) : users;
  const groups = GROUPS.map((key) => ({
    key,
    members: found.filter((user) => groupOf(user) === key),
    // Sans éditeur, le groupe reste affiché pour inviter à en créer un.
  })).filter(({ key, members }) => members.length > 0 || (key === "editors" && !needle));

  const work = {
    promote: (user) => updateUserRole(user.id, "admin"),
    demote: (user) => updateUserRole(user.id, "editor"),
    suspend: (user) => suspendUser(user.id, true),
    reactivate: (user) => suspendUser(user.id, false),
    delete: (user) => deleteUserAdmin(user.id),
  };

  async function run(action, user) {
    setIsPending(true);
    const done = await act(() => work[action](user));
    if (done) toast.success(a(`${action}_done`).replace("{name}", memberName(user)));
    setIsPending(false);
    router.refresh();
    return Boolean(done);
  }

  function handleAction(action, user) {
    if (action === "access") setAccessFor(user);
    else if (CONFIRMED[action]) setConfirming({ action, user });
    else run(action, user);
  }

  const menu = (user, className) =>
    user.id !== currentUserId && (
      <MemberMenu
        user={user}
        disabled={isPending}
        onAction={(action) => handleAction(action, user)}
        className={className}
      />
    );
  const created = (user) => recordedDay(user.createdAt, locale);

  const columns = [
    {
      key: "user",
      label: a("user"),
      className: "w-[38%]",
      cell: (user) => <MemberIdentity user={user} isSelf={user.id === currentUserId} />,
    },
    {
      key: "status",
      label: a("status"),
      className: "w-[16%]",
      cell: (user) => <MemberStatus user={user} />,
    },
    {
      key: "phone",
      label: a("phone"),
      className: "w-[18%] truncate text-ink-300",
      cell: (user) => user.phone,
    },
    {
      key: "events",
      label: a("events"),
      numeric: true,
      className: "w-[10%] text-ink-100",
      cell: (user) => user.eventCount,
    },
    { key: "created", label: a("created_on"), className: "pl-6 text-ink-300", cell: created },
    { key: "actions", label: a("actions"), quiet: true, numeric: true, className: "w-16", cell: (user) => menu(user) },
  ];

  return (
    <>
      {users.length > SEARCH_FROM && (
        <SearchField
          label={a("search_members")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mb-6 max-w-md"
        />
      )}

      {groups.length === 0 ? (
        <div className="surface">
          <EmptyState title={t("common.no_results")} />
        </div>
      ) : (
        <div className="grid gap-8">
          {groups.map(({ key, members }) => {
            const folded = key === "suspended" && !needle && !showSuspended;
            return (
              <Panel
                key={key}
                title={
                  <>
                    {a(`group_${key}`)}{" "}
                    <span className="text-ink-400">{members.length}</span>
                  </>
                }
                description={a(`group_${key}_desc`)}
                action={
                  key === "suspended" &&
                  !needle && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-expanded={!folded}
                      onClick={() => setShowSuspended(folded)}
                    >
                      {t(folded ? "common.show" : "common.hide")}
                    </Button>
                  )
                }
                className={folded ? "[&>div]:border-b-0" : ""}
              >
                {folded ? null : members.length === 0 ? (
                  <EmptyState title={a("no_editors")} description={a("no_editors_desc")} />
                ) : (
                  <DataTable
                    caption={a(`group_${key}`)}
                    rows={members}
                    columns={columns}
                    fixed
                    stacked={(user) => (
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <MemberIdentity user={user} isSelf={user.id === currentUserId} />
                          <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-ink-400">
                            <MemberStatus user={user} />
                            {user.phone && <span data-numeric>{user.phone}</span>}
                            <span>
                              {a("events")}{" "}
                              <span data-numeric className="text-ink-100">
                                {user.eventCount}
                              </span>
                            </span>
                            <span>
                              {a("created_on")} {created(user)}
                            </span>
                          </div>
                        </div>
                        {menu(user, "-mt-1 -mr-1.5")}
                      </div>
                    )}
                  />
                )}
              </Panel>
            );
          })}
        </div>
      )}

      {/* Une seule fenêtre d'accès et une seule question pour toute la liste. */}
      <AccessDialog
        open={Boolean(accessFor)}
        onOpenChange={(open) => !open && setAccessFor(null)}
        user={accessFor}
      />
      <ConfirmDialog
        open={Boolean(confirming)}
        onClose={() => setConfirming(null)}
        title={
          confirming
            ? a(`${confirming.action}_confirm`).replace("{name}", memberName(confirming.user))
            : ""
        }
        description={confirming ? a(`${confirming.action}_body`) : ""}
        confirmLabel={confirming ? a(CONFIRMED[confirming.action]) : ""}
        destructive={confirming?.action === "delete"}
        onConfirm={() => run(confirming.action, confirming.user)}
      />
    </>
  );
}
