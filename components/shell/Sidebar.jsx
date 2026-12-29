"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";

import BrandMark from "@/components/common/BrandMark";
import InitialAvatar from "@/components/common/InitialAvatar";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import { isPageActive } from "@/components/shell/navigation";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useTranslation } from "@/lib/i18n/Context";

/** Un élément du panneau replié n'a plus de libellé : une étiquette le dit. */
function WithLabel({ show, label, children }) {
  if (!show) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * Panneau latéral, sur grand écran. La page ouverte est éclairée depuis la
 * gauche. En pied, le compte mène aux paramètres.
 */
export default function Sidebar({ user, navigation, canCreate, isCollapsed, onToggleCollapse }) {
  const pathname = usePathname();
  const { t } = useTranslation();
  const name = user.name || user.email;

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex ${
        isCollapsed ? "w-[76px]" : "w-62"
      }`}
    >
      <div
        className={`flex h-20 shrink-0 items-center ${isCollapsed ? "justify-center" : "justify-between pr-3 pl-6"}`}
      >
        <BrandMark href="/dashboard" showName={!isCollapsed} />
        {!isCollapsed && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggleCollapse}
            aria-label={t("portal.sidebar.collapse")}
          >
            <PanelLeftClose strokeWidth={1.5} />
          </Button>
        )}
      </div>

      {canCreate && (
        <div className="px-4 pb-2">
          <WithLabel show={isCollapsed} label={t("portal.sidebar.new_event")}>
            <Button asChild variant="outline" size={isCollapsed ? "icon" : "default"} className={isCollapsed ? "" : "w-full"}>
              <Link href="/dashboard/events/new" aria-label={t("portal.sidebar.new_event")}>
                <Plus />
                {!isCollapsed && t("portal.sidebar.new_event")}
              </Link>
            </Button>
          </WithLabel>
        </div>
      )}

      <nav
        aria-label={t("portal.sidebar.main_nav")}
        className="no-scrollbar flex-1 overflow-y-auto px-4 py-4"
      >
        {navigation.map((group) => (
          <div key={group.key} className="mb-6 last:mb-0">
            {group.label &&
              (isCollapsed ? (
                <hr className="mx-2 mb-4 border-sidebar-border" />
              ) : (
                <p className="mb-2 px-3 text-xs text-ink-400">{t(group.label)}</p>
              ))}
            <ul className="space-y-0.5">
              {group.items.map(({ key, icon: Icon, pages }) => {
                const active = pages.some((page) => isPageActive(pathname, page));
                return (
                  <li key={key}>
                    <WithLabel show={isCollapsed} label={t(key)}>
                      <Link
                        href={pages[0].href}
                        aria-current={active ? "page" : undefined}
                        aria-label={isCollapsed ? t(key) : undefined}
                        className={`flex h-11 items-center gap-3 rounded-md text-sm font-medium transition-colors duration-150 ${
                          isCollapsed ? "justify-center" : "px-3"
                        } ${
                          active
                            ? "bg-linear-to-r from-flame/22 to-transparent text-ink-50"
                            : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-ink-50"
                        }`}
                      >
                        <Icon
                          className={`size-5 shrink-0 ${active ? "text-flame" : "text-ink-400"}`}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                        {!isCollapsed && t(key)}
                      </Link>
                    </WithLabel>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={`border-t border-sidebar-border p-3 ${isCollapsed ? "space-y-1" : ""}`}>
        <WithLabel show={isCollapsed} label={t("portal.sidebar.settings")}>
          <Link
            href="/dashboard/settings"
            aria-current={pathname === "/dashboard/settings" ? "page" : undefined}
            aria-label={isCollapsed ? t("portal.sidebar.settings") : undefined}
            className={`flex items-center gap-3 rounded-md py-2 transition-colors hover:bg-sidebar-accent aria-[current=page]:bg-sidebar-accent ${
              isCollapsed ? "justify-center" : "px-2.5"
            }`}
          >
            <InitialAvatar name={name} />
            {!isCollapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink-50">{name}</span>
                <span className="block truncate text-xs text-ink-400">
                  {t(`portal.admin.role_${user.role}`)}
                </span>
              </span>
            )}
          </Link>
        </WithLabel>

        <div className={`mt-1 flex items-center ${isCollapsed ? "flex-col gap-1" : "justify-between"}`}>
          {isCollapsed ? (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onToggleCollapse}
              aria-label={t("portal.sidebar.expand")}
            >
              <PanelLeftOpen strokeWidth={1.5} />
            </Button>
          ) : (
            <LanguageSwitcher />
          )}
          <WithLabel show={isCollapsed} label={t("portal.sidebar.sign_out")}>
            <Button
              variant="ghost"
              size={isCollapsed ? "icon-sm" : "sm"}
              type="submit"
              form="logout-form"
              aria-label={isCollapsed ? t("portal.sidebar.sign_out") : undefined}
            >
              <LogOut strokeWidth={1.5} />
              {!isCollapsed && t("portal.sidebar.sign_out")}
            </Button>
          </WithLabel>
        </div>
      </div>
    </aside>
  );
}
