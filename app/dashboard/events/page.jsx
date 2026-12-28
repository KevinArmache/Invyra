import Link from "next/link";
import { Plus } from "lucide-react";

import { requireAuth } from "@/app/actions/auth";
import { getEventsPage } from "@/app/actions/event";
import { getTranslations } from "@/lib/i18n/server";
import SearchForm from "@/components/common/SearchForm";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shell/primitives";
import EventsBrowser from "@/components/events/EventsBrowser";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.events.list.title") };
}

/** Jour de la requête (AAAA-MM-JJ, UTC), pour les comptes à rebours. */
function requestDay() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Événements de toute l'équipe. Recherche et pages passent par l'adresse et
 * se font en base : la liste réunit tous les clients, elle ne se charge pas
 * en entier.
 */
export default async function EventsPage({ searchParams }) {
  const { permissions } = await requireAuth();
  const params = await searchParams;
  const [{ events, totalAll, page, pageCount, query }, { t }] = await Promise.all([
    getEventsPage({ query: params.q, page: params.page }),
    getTranslations(),
  ]);

  return (
    <>
      <PageHeader
        title={t("portal.events.list.title")}
        subtitle={t("portal.events.list.subtitle")}
        action={
          permissions["event.create"] && (
            <Button asChild size="lg">
              <Link href="/dashboard/events/new" className="group">
                <Plus size={18} className="transition-transform duration-300 group-hover:rotate-90" />
                {t("portal.events.list.create_btn")}
              </Link>
            </Button>
          )
        }
      />

      {totalAll > 0 && (
        <SearchForm
          action="/dashboard/events"
          query={query}
          label={t("portal.events.list.search_placeholder")}
        />
      )}

      <EventsBrowser
        events={events}
        query={query}
        page={page}
        pageCount={pageCount}
        today={requestDay()}
        can={permissions}
      />
    </>
  );
}
