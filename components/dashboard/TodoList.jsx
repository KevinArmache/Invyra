import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { Panel } from "@/components/shell/primitives";
import { dotted } from "@/lib/i18n/typography";
import { shortDay } from "@/lib/invitation/dates";

/**
 * Ce qu'il reste à faire, un événement par ligne : la prochaine étape de
 * chacun, d'après ses données (voir nextStep), et le lien qui y mène.
 *
 * @param {Array<{ event: object, step: { key, href, count? } }>} props.items
 */
export default function TodoList({ items, t, locale }) {
  return (
    <Panel title={t("dashboard.todo.title")}>
      {items.length === 0 ? (
        <p className="px-5 py-8 text-sm text-ink-300 sm:px-6">{t("dashboard.todo.empty")}</p>
      ) : (
        <ul className="divide-y divide-ink-700">
          {items.map(({ event, step }) => (
            <li key={event.id}>
              <Link
                href={step.href}
                className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-ink-800 sm:px-6"
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full border-[1.5px] border-flame"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-ink-50">
                    {t(`dashboard.todo.${step.key}`).replace("{count}", String(step.count ?? ""))}
                  </span>
                  <span className="mt-0.5 block truncate text-sm text-ink-400">
                    {dotted([event.title, shortDay(event.eventDate, locale)])}
                  </span>
                </span>
                <ChevronRight
                  className="size-4.5 shrink-0 text-ink-400 transition-colors group-hover:text-flame"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
