import Link from "next/link";

import { getSession } from "@/app/actions/auth";
import { siteLinks } from "@/components/site/links";
import { getOpenCatalogs } from "@/lib/catalog/data";
import { getTranslations } from "@/lib/i18n/server";
import { SITE_NAME, WHATSAPP_URL } from "@/lib/site";

const LINK = "py-1 text-sm text-ink-100 transition-colors hover:text-flame";

/**
 * Les liens du bas de page, communs à l'accueil et aux autres pages publiques.
 * L'accueil retire WhatsApp, déjà parmi ses contacts (SiteContacts).
 */
export default async function SiteLinks({ className = "", whatsapp = true }) {
  const [session, catalogs, { t }] = await Promise.all([
    getSession(),
    getOpenCatalogs(),
    getTranslations(),
  ]);
  return (
    <nav aria-label={t("site.footer")} className={className}>
      <ul className="flex flex-wrap gap-x-7 gap-y-1.5">
        {siteLinks(catalogs, t).map(({ id, href, label }) => (
          <li key={id}>
            <Link href={href} className={LINK}>
              {label}
            </Link>
          </li>
        ))}
        {whatsapp && (
          <li>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
              WhatsApp
            </a>
          </li>
        )}
        <li>
          <Link href={session ? "/dashboard" : "/login"} className={LINK}>
            {session ? t("site.dashboard") : t("site.sign_in")}
          </Link>
        </li>
      </ul>
    </nav>
  );
}

/** « © 2026 Invyra » */
export function Copyright({ className = "" }) {
  return (
    <p className={`text-[0.8125rem] text-ink-400 ${className}`}>
      © {new Date().getFullYear()} {SITE_NAME}
    </p>
  );
}
