"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, Plus, X } from "lucide-react";

import InitialAvatar from "@/components/common/InitialAvatar";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import { isPageActive } from "@/components/shell/navigation";
import { Button } from "@/components/ui/button";
import { closeClasses } from "@/components/ui/overlay";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useTranslation } from "@/lib/i18n/Context";

const slot =
  "flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 pt-2.5 pb-2 text-[0.6875rem] font-medium transition-colors";

/**
 * Barre du bas, sur téléphone et tablette : les trois pages de tous les jours,
 * la création au centre, et le reste derrière « Menu ».
 */
export default function MobileNav({ user, navigation, canCreate }) {
  const pathname = usePathname();
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const [main, ...others] = navigation;
  const [home, events, templates] = main.items;
  const name = user.name || user.email;
  const inMenu =
    pathname === "/dashboard/settings" ||
    others.some((group) =>
      group.items.some(({ pages }) => pages.some((page) => isPageActive(pathname, page))),
    );

  function tab({ key, icon: Icon, pages }) {
    const active = pages.some((page) => isPageActive(pathname, page));
    return (
      <Link
        key={key}
        href={pages[0].href}
        aria-current={active ? "page" : undefined}
        className={`${slot} ${active ? "text-ink-50" : "text-ink-400"}`}
      >
        <Icon className={`size-5.5 ${active ? "text-flame" : ""}`} strokeWidth={1.5} aria-hidden="true" />
        <span className="max-w-full truncate">{t(key)}</span>
      </Link>
    );
  }

  return (
    <nav
      aria-label={t("portal.sidebar.main_nav")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-700 bg-ink-950 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto flex max-w-xl items-stretch">
        {tab(home)}
        {tab(events)}
        {canCreate && (
          <Link
            href="/dashboard/events/new"
            aria-label={t("portal.sidebar.new_event")}
            className={slot}
          >
            <span className="plate flex h-11 w-14 items-center justify-center bg-flame text-ink-900">
              <Plus className="size-5.5" aria-hidden="true" />
            </span>
          </Link>
        )}
        {templates && tab(templates)}

        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger className={`${slot} ${inMenu ? "text-ink-50" : "text-ink-400"}`}>
            <Menu className={`size-5.5 ${inMenu ? "text-flame" : ""}`} strokeWidth={1.5} aria-hidden="true" />
            {t("portal.sidebar.menu")}
          </SheetTrigger>
          <SheetContent>
            <SheetTitle className="sr-only">{t("portal.sidebar.menu")}</SheetTitle>
            <SheetDescription className="sr-only">{t("portal.sidebar.main_nav")}</SheetDescription>
            <SheetClose className={`${closeClasses} top-4 right-4`}>
              <X aria-hidden="true" />
              <span className="sr-only">{t("common.close")}</span>
            </SheetClose>

            <Link
              href="/dashboard/settings"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-4 border-b border-ink-700 py-5 pr-16 pl-5"
            >
              <InitialAvatar name={name} className="size-12 text-3xl" />
              <span className="min-w-0">
                <span className="block truncate font-semibold text-ink-50">{name}</span>
                <span className="block truncate text-sm text-ink-400">
                  {t("portal.sidebar.settings")}
                </span>
              </span>
            </Link>

            <div className="overflow-y-auto px-5 py-3">
              {others.map((group) => (
                <div key={group.key} className="py-2">
                  <p className="mb-1 text-xs text-ink-400">{t(group.label)}</p>
                  <ul>
                    {group.items.map(({ key, icon: Icon, pages }) => (
                      <li key={key}>
                        <Link
                          href={pages[0].href}
                          onClick={() => setIsOpen(false)}
                          className="flex h-13 items-center gap-3.5 border-b border-ink-700 font-medium text-ink-50"
                        >
                          <Icon className="size-5 text-ink-400" strokeWidth={1.5} aria-hidden="true" />
                          {t(key)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="flex items-center justify-between py-3">
                <LanguageSwitcher />
                <Button variant="ghost" type="submit" form="logout-form">
                  <LogOut strokeWidth={1.5} />
                  {t("portal.sidebar.sign_out")}
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
