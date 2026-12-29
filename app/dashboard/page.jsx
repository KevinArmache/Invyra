import Link from "next/link";
import { Plus } from "lucide-react";

import { requireAuth } from "@/app/actions/auth";
import { getEvents, getRecentActivity } from "@/app/actions/event";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import Figures from "@/components/dashboard/Figures";
import LaterEvents from "@/components/dashboard/LaterEvents";
import NextEvent from "@/components/dashboard/NextEvent";
import TodoList from "@/components/dashboard/TodoList";
import { EmptyState, PageHeader } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { daysUntil, nextStep } from "@/lib/events/summary";
import { getTranslations } from "@/lib/i18n/server";

const TODO_LIMIT = 6;
const LATER_LIMIT = 4;

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("dashboard.title") };
}

/**
 * Heure de la requête. Ce composant est rendu sur le serveur à chaque
 * visite (layout dynamique) : l'heure est une donnée de la requête, au même
 * titre que la session, pas un effet de bord du rendu.
 */
function requestTime() {
  return Date.now();
}

/**
 * Accueil de l'espace : le prochain événement, ce qu'il reste à faire, ce qui
 * vient de se passer, puis les chiffres d'ensemble pour qui a le droit de les
 * voir.
 */
export default async function DashboardPage() {
  const { name, permissions: can } = await requireAuth();
  const [events, activity, { t, locale }] = await Promise.all([
    getEvents(),
    getRecentActivity(8),
    getTranslations(),
  ]);
  const now = requestTime();
  const today = new Date(now).toISOString().slice(0, 10);

  const upcoming = events
    .filter((event) => event.status !== "archived" && daysUntil(event.eventDate, today) >= 0)
    .filter((event) => event.eventDate)
    .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
  const undated = events.filter((event) => event.status !== "archived" && !event.eventDate);
  const [next, ...later] = upcoming;

  const todos = [...upcoming, ...undated]
    .map((event) => ({ event, step: nextStep(event, can) }))
    .filter(({ step }) => step)
    .slice(0, TODO_LIMIT);

  const firstName = name?.trim().split(/\s+/)[0];
  const others = events.filter((event) => event.id !== next?.id);

  return (
    <>
      <PageHeader
        title={
          firstName
            ? t("dashboard.greeting").replace("{name}", firstName)
            : t("dashboard.greeting_anonymous")
        }
        subtitle={t("dashboard.welcome")}
      />

      {next ? (
        <NextEvent event={next} now={now} t={t} locale={locale} />
      ) : (
        <div className="surface lit [--lit-x:50%]">
          <EmptyState
            title={t(events.length === 0 ? "dashboard.no_events" : "dashboard.no_upcoming_title")}
            description={t(
              events.length === 0 ? "dashboard.no_events_desc" : "dashboard.no_upcoming_desc",
            )}
            action={
              can["event.create"] && (
                <Button asChild size="lg">
                  <Link href="/dashboard/events/new">
                    <Plus aria-hidden="true" />
                    {t("dashboard.create_event")}
                  </Link>
                </Button>
              )
            }
          />
        </div>
      )}

      {events.length > 0 && (
        <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:items-start">
          <div className="space-y-8">
            <TodoList items={todos} t={t} locale={locale} />
            {others.length > 0 && (
              <LaterEvents
                title={t(later.length > 0 ? "dashboard.later" : "dashboard.recent_events")}
                events={(later.length > 0 ? later : others).slice(0, LATER_LIMIT)}
                t={t}
                locale={locale}
              />
            )}
          </div>
          <ActivityFeed t={t} locale={locale} items={activity} now={now} />
        </div>
      )}

      {can["stats.view"] && events.length > 0 && <Figures events={events} t={t} />}
    </>
  );
}
