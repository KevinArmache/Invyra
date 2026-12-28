"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, ContactRound, Link2, Search, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { deleteContactAdmin } from "@/app/actions/admin";
import PaginationNav from "@/components/common/PaginationNav";
import { EmptyState, Panel } from "@/components/shell/primitives";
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
import { useTranslation } from "@/lib/i18n/Context";

/** Adresse d'une page de la liste, recherche comprise. */
function contactsHref(query, page) {
  const search = new URLSearchParams();
  if (query) search.set("q", query);
  if (page > 1) search.set("page", String(page));
  const suffix = search.toString();
  return `/admin/contacts${suffix ? `?${suffix}` : ""}`;
}

/** E-mail et téléphone, cliquables pour écrire ou appeler. */
function Coordinates({ contact }) {
  const dial = contact.phone.replace(/[^\d+]/g, "");
  return (
    <div className="min-w-0 space-y-0.5">
      {contact.email && (
        <a
          href={`mailto:${contact.email}`}
          className="block truncate text-ink-100 transition-colors hover:text-gold"
        >
          {contact.email}
        </a>
      )}
      {contact.phone && (
        <a
          href={`tel:${dial}`}
          data-numeric
          className="block truncate text-ink-300 transition-colors hover:text-gold"
        >
          {contact.phone}
        </a>
      )}
    </div>
  );
}

/** Comment le contact a été obtenu : lien unique, ou ajout par l'hôte. */
function SourceBadge({ source }) {
  const { t } = useTranslation();
  const Icon = source === "link" ? Link2 : UserPlus;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs whitespace-nowrap text-ink-300">
      <Icon className="h-3 w-3" aria-hidden="true" />
      {t(`portal.admin.contacts_source_${source}`)}
    </span>
  );
}

/**
 * Événement où le contact a été obtenu : un lien tant qu'il existe, sinon son
 * titre et sa date d'alors.
 */
function EventReference({ contact, eventDay }) {
  const { t } = useTranslation();
  return (
    <div className="min-w-0">
      {contact.eventId ? (
        <Link
          href={`/dashboard/events/${contact.eventId}`}
          className="block truncate text-ink-100 transition-colors hover:text-gold"
        >
          {contact.eventTitle}
        </Link>
      ) : (
        <p className="truncate text-ink-100">{contact.eventTitle}</p>
      )}
      <p className="truncate text-xs text-ink-400">
        {[
          contact.eventDate && eventDay(contact.eventDate),
          !contact.eventId && t("portal.admin.contacts_event_deleted"),
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </div>
  );
}

/**
 * Une page du répertoire des contacts. Sur grand écran, un tableau ; en
 * dessous, des cartes empilées.
 *
 * @param {string} props.query      recherche en cours, "" sans recherche
 * @param {number} props.page       page affichée (à partir de 1)
 * @param {number} props.pageCount
 */
export default function ContactsTable({ contacts, query, page, pageCount }) {
  const { t, locale } = useTranslation();
  const router = useRouter();
  const [pendingDelete, setPendingDelete] = useState(null);
  const [isPending, startTransition] = useTransition();

  // En UTC : le rendu serveur et l'hydratation affichent le même jour.
  function day(date) {
    return new Date(date).toLocaleDateString(locale === "fr" ? "fr-FR" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  function confirmDelete() {
    const target = pendingDelete;
    setPendingDelete(null);
    startTransition(async () => {
      try {
        await deleteContactAdmin(target.id);
        toast.success(t("portal.admin.contacts_deleted"));
        router.refresh();
      } catch {
        toast.error(t("common.error"));
      }
    });
  }

  function deleteButton(contact) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-ink-400 hover:text-destructive"
        disabled={isPending}
        onClick={() => setPendingDelete(contact)}
        aria-label={t("portal.admin.contacts_delete_label").replace("{name}", contact.name)}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    );
  }

  if (contacts.length === 0) {
    return (
      <Panel delay={180}>
        <EmptyState
          icon={query ? Search : ContactRound}
          title={t(query ? "common.no_results" : "portal.admin.contacts_empty")}
          description={query ? undefined : t("portal.admin.contacts_empty_desc")}
          action={
            query ? (
              <Button asChild variant="outline">
                <Link href="/admin/contacts">{t("portal.admin.contacts_show_all")}</Link>
              </Button>
            ) : undefined
          }
        />
      </Panel>
    );
  }

  return (
    <>
      <Panel delay={180}>
        {/* Mobile et tablette : cartes empilées. */}
        <ul className="divide-y divide-border/60 lg:hidden">
          {contacts.map((contact) => (
            <li key={contact.id} className="p-4 text-sm sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base text-ink-50 wrap-break-word">{contact.name}</p>
                  <div className="mt-1">
                    <Coordinates contact={contact} />
                  </div>
                </div>
                {deleteButton(contact)}
              </div>

              <div className="mt-3 flex items-start gap-2">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-gold/80"
                  aria-label={t("portal.admin.contacts_col_event")}
                />
                <EventReference contact={contact} eventDay={day} />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <SourceBadge source={contact.source} />
                <p className="text-xs text-ink-400">
                  {t("portal.admin.contacts_col_date")} : {day(contact.createdAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        {/* Grand écran : tableau. */}
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[56rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border/60 text-left">
                <th scope="col" className="px-5 py-3 font-normal text-ink-400">
                  {t("portal.admin.contacts_col_name")}
                </th>
                <th scope="col" className="px-3 py-3 font-normal text-ink-400">
                  {t("portal.admin.contacts_col_coordinates")}
                </th>
                <th scope="col" className="px-3 py-3 font-normal text-ink-400">
                  {t("portal.admin.contacts_col_event")}
                </th>
                <th scope="col" className="px-3 py-3 font-normal text-ink-400">
                  {t("portal.admin.contacts_col_source")}
                </th>
                <th scope="col" className="px-3 py-3 font-normal text-ink-400">
                  {t("portal.admin.contacts_col_date")}
                </th>
                <th scope="col" className="px-5 py-3">
                  <span className="sr-only">{t("portal.admin.actions")}</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border/60">
              {contacts.map((contact, index) => (
                <tr
                  key={contact.id}
                  className="animate-rise transition-colors duration-300 hover:bg-ink-800/40"
                  style={{ "--rise-delay": `${200 + Math.min(index, 12) * 40}ms` }}
                >
                  <th scope="row" className="max-w-[14rem] px-5 py-3.5 text-left font-normal">
                    <p className="truncate text-ink-100" title={contact.name}>
                      {contact.name}
                    </p>
                  </th>
                  <td className="max-w-[16rem] px-3 py-3.5">
                    <Coordinates contact={contact} />
                  </td>
                  <td className="max-w-[16rem] px-3 py-3.5">
                    <EventReference contact={contact} eventDay={day} />
                  </td>
                  <td className="px-3 py-3.5">
                    <SourceBadge source={contact.source} />
                  </td>
                  <td className="px-3 py-3.5 whitespace-nowrap text-ink-300">
                    {day(contact.createdAt)}
                  </td>
                  <td className="px-5 py-3.5 text-right">{deleteButton(contact)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <PaginationNav
        page={page}
        pageCount={pageCount}
        hrefFor={(value) => contactsHref(query, value)}
      />

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("portal.admin.contacts_delete_confirm").replace(
                "{name}",
                pendingDelete?.name ?? "",
              )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("portal.admin.contacts_delete_body")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("portal.admin.delete_forever")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
