import Link from "next/link";
import { Images, MailOpen, Route, Ticket } from "lucide-react";

import { guestLinks } from "@/lib/invitation/guest-space";

export const GUEST_ICONS = {
  invitation: MailOpen,
  ticket: Ticket,
  directions: Route,
  memories: Images,
};

/**
 * Les pages de l'invité : une barre sous le pouce sur téléphone, des liens dans
 * l'en-tête au-delà. Par-dessus l'invitation elle-même, voir GuestDock.
 *
 * @param {object} props.space  ce qu'il peut ouvrir (lib/invitation/guest-space.js)
 * @param {"ticket"|"directions"|"memories"} props.current
 */
export default function GuestNav({ token, space, current, t }) {
  return (
    <nav
      aria-label={t("invite.nav.label")}
      className="max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-40 max-sm:border-t max-sm:border-ink-700 max-sm:bg-ink-950 max-sm:pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex sm:gap-6 lg:gap-8">
        {guestLinks(token, space).map(({ key, href }) => {
          const Icon = GUEST_ICONS[key];
          const active = key === current;
          return (
            <li key={key} className="max-sm:min-w-0 max-sm:flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 pt-2.5 pb-2 text-[0.6875rem] font-medium transition-colors hover:text-ink-50 sm:border-b sm:px-0.5 sm:py-1.5 sm:text-sm ${
                  active ? "text-ink-50 sm:border-flame" : "text-ink-300 sm:border-transparent"
                }`}
              >
                <Icon
                  className={`size-5.5 sm:hidden ${active ? "text-flame" : ""}`}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="max-sm:max-w-full max-sm:truncate">{t(`invite.nav.${key}`)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
