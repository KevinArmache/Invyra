import Link from "next/link";
import { Mail } from "lucide-react";

import { getContactsAdmin } from "@/app/actions/admin";
import { requirePermission } from "@/app/actions/auth";
import { getTranslations } from "@/lib/i18n/server";
import SearchForm from "@/components/common/SearchForm";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shell/primitives";
import ContactsTable from "@/components/admin/ContactsTable";
import ExportContactsButton from "@/components/admin/ExportContactsButton";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.admin.contacts") };
}

/**
 * Répertoire des contacts invités (voir lib/guests/contacts.js). Recherche et
 * pages passent par l'adresse et se font en base : la liste grandit à chaque
 * invité, elle ne se charge pas en entier comme celle des utilisateurs.
 */
export default async function AdminContactsPage({ searchParams }) {
  const { permissions } = await requirePermission("contact.manage");
  const params = await searchParams;
  const [{ contacts, total, page, pageCount, query }, { t }] = await Promise.all([
    getContactsAdmin({ query: params.q, page: params.page }),
    getTranslations(),
  ]);

  return (
    <>
      <PageHeader
        title={t("portal.admin.contacts_title")}
        subtitle={t(
          query ? "portal.admin.contacts_found" : "portal.admin.contacts_count",
        ).replace("{count}", String(total))}
        action={
          total > 0 ? (
            <div className="flex flex-wrap gap-2">
              <ExportContactsButton query={query} />
              {permissions["campaign.send"] && (
                <Button asChild>
                  <Link href="/admin/emails/new?audience=contacts">
                    <Mail />
                    {t("portal.admin.send_email")}
                  </Link>
                </Button>
              )}
            </div>
          ) : null
        }
      />

      <SearchForm
        action="/admin/contacts"
        query={query}
        label={t("portal.admin.contacts_search")}
      />

      <ContactsTable
        contacts={contacts}
        query={query}
        page={page}
        pageCount={pageCount}
      />
    </>
  );
}
