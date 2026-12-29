"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteContactAdmin } from "@/app/actions/admin";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import DataTable from "@/components/common/DataTable";
import PaginationNav from "@/components/common/PaginationNav";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";
import { recordedDay, shortDay } from "@/lib/invitation/dates";

const link = "transition-colors hover:text-flame";

/** E-mail et téléphone, à toucher pour écrire ou appeler. */
function Coordinates({ contact }) {
  return (
    <span className="block min-w-0">
      {contact.email && (
        <a href={`mailto:${contact.email}`} className={`block truncate text-ink-100 ${link}`}>
          {contact.email}
        </a>
      )}
      {contact.phone && (
        <a
          href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
          data-numeric
          className={`block truncate text-ink-300 ${link}`}
        >
          {contact.phone}
        </a>
      )}
    </span>
  );
}

/**
 * Événement où le contact a été obtenu : un lien tant qu'il existe, sinon son
 * titre et sa date d'alors.
 */
function Origin({ contact }) {
  const { t, locale } = useTranslation();
  const details = dotted([
    shortDay(contact.eventDate, locale),
    !contact.eventId && t("portal.admin.contacts_event_deleted"),
  ]);

  return (
    <span className="block min-w-0">
      {contact.eventId ? (
        <Link
          href={`/dashboard/events/${contact.eventId}`}
          className={`block truncate text-ink-100 ${link}`}
        >
          {contact.eventTitle}
        </Link>
      ) : (
        <span className="block truncate text-ink-100">{contact.eventTitle}</span>
      )}
      {details && <span className="block truncate text-xs text-ink-400">{details}</span>}
    </span>
  );
}

/** Adresse d'une page de la liste, recherche comprise. */
function contactsHref(query, page) {
  const params = new URLSearchParams({
    ...(query && { q: query }),
    ...(page > 1 && { page: String(page) }),
  }).toString();
  return params ? `/admin/contacts?${params}` : "/admin/contacts";
}

/** Une page du répertoire des contacts (voir getContactsAdmin). */
export default function ContactsTable({ contacts, query, page, pageCount }) {
  const { t, locale } = useTranslation();
  const a = (key) => t(`portal.admin.contacts_${key}`);
  const router = useRouter();
  const act = useAction();
  const [deleting, setDeleting] = useState(null);

  const source = (contact) => a(`source_${contact.source}`);
  const recorded = (contact) => recordedDay(contact.createdAt, locale);
  const remove = (contact, className) => (
    <Button
      variant="ghost"
      size="icon-sm"
      className={className}
      onClick={() => setDeleting(contact)}
      aria-label={a("delete_label").replace("{name}", contact.name)}
    >
      <Trash2 aria-hidden="true" />
    </Button>
  );

  const columns = [
    {
      key: "name",
      label: a("col_name"),
      className: "max-w-56",
      cell: (contact) => (
        <span className="block truncate text-[0.9375rem] text-ink-50" title={contact.name}>
          {contact.name}
        </span>
      ),
    },
    {
      key: "coordinates",
      label: a("col_coordinates"),
      className: "max-w-64",
      cell: (contact) => <Coordinates contact={contact} />,
    },
    {
      key: "event",
      label: a("col_event"),
      className: "max-w-64",
      cell: (contact) => <Origin contact={contact} />,
    },
    {
      key: "source",
      label: a("col_source"),
      className: "whitespace-nowrap text-ink-300",
      cell: source,
    },
    {
      key: "date",
      label: a("col_date"),
      className: "whitespace-nowrap text-ink-300",
      cell: recorded,
    },
    {
      key: "actions",
      label: t("portal.admin.actions"),
      quiet: true,
      numeric: true,
      className: "w-16",
      cell: (contact) => remove(contact),
    },
  ];

  return (
    <>
      <div className="surface">
        <DataTable
          caption={a("title")}
          rows={contacts}
          columns={columns}
          stacked={(contact) => (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[0.9375rem] wrap-break-word text-ink-50">{contact.name}</p>
                <div className="mt-1">
                  <Coordinates contact={contact} />
                </div>
                <div className="mt-2.5">
                  <Origin contact={contact} />
                </div>
                <p className="mt-0.5 text-xs text-ink-400">
                  {source(contact)}, {recorded(contact)}
                </p>
              </div>
              {remove(contact, "-mt-1.5 -mr-1.5")}
            </div>
          )}
        />
      </div>
      <PaginationNav
        page={page}
        pageCount={pageCount}
        hrefFor={(value) => contactsHref(query, value)}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={a("delete_confirm").replace("{name}", deleting?.name ?? "")}
        description={a("delete_body")}
        confirmLabel={t("portal.admin.delete_forever")}
        destructive
        onConfirm={async () => {
          if (!(await act(() => deleteContactAdmin(deleting.id)))) return false;
          toast.success(a("deleted"));
          router.refresh();
        }}
      />
    </>
  );
}
