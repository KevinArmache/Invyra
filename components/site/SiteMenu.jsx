"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useTranslation } from "@/lib/i18n/Context";

/** Le menu des pages publiques sur téléphone et tablette. */
export default function SiteMenu({ links, account, current, className = "" }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className={`text-ink-50 ${className}`} aria-label={t("site.open_menu")}>
          <Menu className="size-5.5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent aria-describedby={undefined}>
        <div className="flex items-center justify-between px-5 pt-5 sm:px-7">
          <SheetTitle>{t("site.menu")}</SheetTitle>
          <SheetClose asChild>
            <Button variant="ghost" size="icon" aria-label={t("site.close_menu")}>
              <X className="size-5" aria-hidden="true" />
            </Button>
          </SheetClose>
        </div>
        <nav aria-label={t("site.main")} className="overflow-y-auto px-5 pt-4 pb-7 sm:px-7">
          <ul className="divide-y divide-ink-700 border-y border-ink-700">
            {[...links, { id: "account", ...account }].map(({ id, href, label }) => (
              <li key={id}>
                <Link
                  href={href}
                  onClick={close}
                  aria-current={id === current ? "page" : undefined}
                  className="block py-4 text-lg text-ink-100 transition-colors hover:text-flame aria-[current=page]:text-flame"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <Button asChild size="lg" className="mt-6 w-full">
            <Link href="/#request" onClick={close}>
              {t("site.request")}
            </Link>
          </Button>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
