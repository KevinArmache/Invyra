import Link from "next/link";
import { LayoutGrid, Rows3 } from "lucide-react";

import { requireAuth } from "@/app/actions/auth";
import { getEventsPage } from "@/app/actions/event";
import Choices from "@/components/common/Choices";
import SearchForm from "@/components/common/SearchForm";
import EventsBrowser from "@/components/events/EventsBrowser";
import { PageHeader } from "@/components/shell/primitives";
import { EVENT_STATUSES, eventsHref } from "@/lib/events/summary";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.events.list.title") };
}

/** Jour de la requête (AAAA-MM-JJ, UTC), pour les comptes à rebours. */
function requestDay() {
  return new Date().toISOString().slice(0, 10);
}

/** Cartes ou tableau : deux liens, l'affichage choisi vit dans l'adresse. */
function ViewToggle({ list, t }) {
  const views = [
    { view: "cards", icon: LayoutGrid },
    { view: "table", icon: Rows3 },
  ];
  return (
    <nav
      aria-label={t("portal.events.list.view_label")}
      className="flex shrink-0 rounded-md border border-ink-600"
    >
      {views.map(({ view, icon: Icon }) => (
        <Link
          key={view}
          href={eventsHref({ ...list, view, page: 1 })}
          scroll={false}
          aria-current={list.view === view ? "true" : undefined}
          aria-label={t(`portal.events.list.view_${view}`)}
          title={t(`portal.events.list.view_${view}`)}
          className="flex w-11 items-center justify-center text-ink-400 transition-colors first:border-r first:border-ink-600 hover:text-ink-50 aria-[current=true]:bg-flame/10 aria-[current=true]:text-flame"
        >
          <Icon className="size-4.5" strokeWidth={1.5} aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}

/**
 * Événements de toute l'équipe. Recherche, état, affichage et pages passent
 * par l'adresse et se font en base : la liste réunit tous les clients, elle ne
 * se charge pas en entier.
 */
export default async function EventsPage({ searchParams }) {
  const { userId, permissions } = await requireAuth();
  const params = await searchParams;
  const [{ events, totalAll, statusCounts, pageCount, ...list }, { t }] = await Promise.all([
    getEventsPage({
      query: params.q,
      status: params.status,
      view: params.view,
      page: params.page,
    }),
    getTranslations(),
  ]);

  const statuses = ["all", ...EVENT_STATUSES].map((value) => ({
    value,
    label: t(value === "all" ? "portal.events.list.all" : `portal.events.edit.status_${value}`),
    count: statusCounts[value],
    href: eventsHref({ ...list, status: value, page: 1 }),
  }));

  return (
    <>
      <PageHeader
        title={t("portal.events.list.title")}
        subtitle={t("portal.events.list.subtitle")}
      />

      {totalAll > 0 && (
        <div className="mb-8 space-y-4">
          <div className="flex justify-between gap-3">
            <SearchForm
              action="/dashboard/events"
              query={list.query}
              label={t("portal.events.list.search_placeholder")}
              keep={{
                status: list.status === "all" ? "" : list.status,
                view: list.view === "cards" ? "" : list.view,
              }}
            />
            <ViewToggle list={list} t={t} />
          </div>
          <Choices
            label={t("portal.events.list.filter_label")}
            options={statuses}
            value={list.status}
            scroll
          />
        </div>
      )}

      <EventsBrowser
        events={events}
        list={list}
        pageCount={pageCount}
        isFiltered={totalAll > 0}
        today={requestDay()}
        currentUserId={userId}
        can={permissions}
      />
    </>
  );
}
