import Form from "next/form";
import Link from "next/link";
import { Mail, Search } from "lucide-react";

import { getContactsAdmin } from "@/app/actions/admin";
import { getTranslations } from "@/lib/i18n/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
              <Button asChild>
                <Link href="/admin/emails/new?audience=contacts">
                  <Mail />
                  {t("portal.admin.send_email")}
                </Link>
              </Button>
            </div>
          ) : null
        }
      />

      <Form
        action="/admin/contacts"
        role="search"
        className="animate-rise mb-6 flex max-w-xl gap-2"
        style={{ "--rise-delay": "100ms" }}
      >
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <Input
            // Recréé quand la recherche change : le champ suit le retour arrière.
            key={query}
            type="search"
            name="q"
            defaultValue={query}
            maxLength={100}
            placeholder={t("portal.admin.contacts_search")}
            aria-label={t("portal.admin.contacts_search")}
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="outline">
          {t("portal.admin.contacts_search_submit")}
        </Button>
      </Form>

      <ContactsTable
        contacts={contacts}
        query={query}
        page={page}
        pageCount={pageCount}
      />
    </>
  );
}
