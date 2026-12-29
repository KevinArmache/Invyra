import Link from "next/link";
import { Mail } from "lucide-react";

import { getContactsAdmin } from "@/app/actions/admin";
import { requirePermission } from "@/app/actions/auth";
import ContactsTable from "@/components/admin/contacts/ContactsTable";
import ExportContactsButton from "@/components/admin/contacts/ExportContactsButton";
import SearchForm from "@/components/common/SearchForm";
import AreaTabs from "@/components/shell/AreaTabs";
import { EmptyState, PageHeader } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/i18n/config";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.admin.contacts") };
}

/**
 * Répertoire des contacts invités (voir lib/guests/contacts.js). Recherche et
 * pages passent par l'adresse et se font en base : la liste grandit à chaque
 * invité.
 */
export default async function ContactsPage({ searchParams }) {
  const { permissions } = await requirePermission("contact.manage");
  const params = await searchParams;
  const [{ contacts, total, page, pageCount, query }, { t, locale }] = await Promise.all([
    getContactsAdmin({ query: params.q, page: params.page }),
    getTranslations(),
  ]);
  const a = (key) => t(`portal.admin.${key}`);

  return (
    <>
      <PageHeader
        back={<AreaTabs area="portal.sidebar.contacts" permissions={permissions} />}
        title={a("contacts_title")}
        subtitle={a("contacts_subtitle")}
        action={
          total > 0 && (
            <>
              <ExportContactsButton query={query} />
              {permissions["campaign.send"] && (
                <Button asChild>
                  <Link href="/admin/emails/new?audience=contacts">
                    <Mail aria-hidden="true" />
                    {a("contacts_write")}
                  </Link>
                </Button>
              )}
            </>
          )
        }
      />

      {(total > 0 || query) && (
        <div className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <SearchForm action="/admin/contacts" query={query} label={a("contacts_search")} />
          <p role="status" className="text-sm text-ink-400">
            {t(
              `portal.admin.contacts_${query ? "found" : "count"}_${total === 1 ? "one" : "other"}`,
            ).replace("{count}", formatCount(total, locale))}
          </p>
        </div>
      )}

      {contacts.length > 0 ? (
        <ContactsTable contacts={contacts} query={query} page={page} pageCount={pageCount} />
      ) : (
        <div className="surface">
          <EmptyState
            title={query ? t("common.no_results") : a("contacts_empty")}
            description={query ? undefined : a("contacts_empty_desc")}
            action={
              query && (
                <Button asChild variant="outline">
                  <Link href="/admin/contacts">{a("contacts_show_all")}</Link>
                </Button>
              )
            }
          />
        </div>
      )}
    </>
  );
}
