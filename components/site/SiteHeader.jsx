import Link from "next/link";

import { getSession } from "@/app/actions/auth";
import BrandMark from "@/components/common/BrandMark";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import Texts from "@/components/common/Texts";
import SiteMenu from "@/components/site/SiteMenu";
import { siteLinks } from "@/components/site/links";
import { Button } from "@/components/ui/button";
import { getOpenCatalogs } from "@/lib/catalog/data";
import { ALL_CATALOGS } from "@/lib/catalog/mediums";
import { getTranslations } from "@/lib/i18n/server";

/**
 * L'en-tête des pages publiques.
 *
 * @param {string} [props.current]  identifiant de la page (voir links.js)
 */
export default async function SiteHeader({ current }) {
  const [session, catalogs, { t }] = await Promise.all([
    getSession(),
    getOpenCatalogs(),
    getTranslations(),
  ]);
  return <HeaderBar catalogs={catalogs} signedIn={Boolean(session)} current={current} t={t} />;
}

/**
 * Le même pour la 404, sans rien lire en base : Next glisse la 404 dans chaque
 * page du site, qui ferait alors une requête de plus. « Connexion » mène à son
 * espace une personne déjà connectée.
 */
export async function LostHeader() {
  const { t } = await getTranslations();
  return <HeaderBar catalogs={ALL_CATALOGS} signedIn={false} t={t} />;
}

/**
 * Posé sur la nuit de la page, il s'y fond : pas de barre, seulement un voile
 * qui garde les liens lisibles.
 */
function HeaderBar({ catalogs, signedIn, current, t }) {
  const links = siteLinks(catalogs, t).filter((link) => !link.footerOnly);
  const account = signedIn
    ? { href: "/dashboard", label: t("site.dashboard") }
    : { href: "/login", label: t("site.sign_in") };

  return (
    <header className="fixed inset-x-0 top-0 z-40 bg-linear-to-b from-ink-900 from-45% via-ink-900/80 via-75% to-transparent pt-[env(safe-area-inset-top,0px)] pb-5">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-flame focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        {t("common.skip")}
      </a>
      <div className="mx-auto flex h-16 max-w-[100rem] items-center gap-2 px-5 sm:px-8 lg:px-14">
        <BrandMark href="/" size="sm" className="mr-auto" />
        <nav aria-label={t("site.main")} className="hidden items-center lg:mr-6 lg:flex">
          {links.map(({ id, href, label }) => (
            <Link
              key={id}
              href={href}
              aria-current={id === current ? "page" : undefined}
              className="relative px-3.5 py-2 text-sm font-medium text-ink-100 transition-colors after:absolute after:inset-x-3.5 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-flame after:transition-transform after:duration-300 hover:text-flame aria-[current=page]:text-ink-50 aria-[current=page]:after:scale-x-100"
            >
              {label}
            </Link>
          ))}
        </nav>
        <LanguageSwitcher />
        <Button asChild variant="ghost" size="sm" className="hidden text-ink-100 lg:inline-flex">
          <Link href={account.href}>{account.label}</Link>
        </Button>
        <Button asChild variant="outline" size="sm" className="ml-2 hidden sm:inline-flex">
          <Link href="/#request">{t("site.request")}</Link>
        </Button>
        <Texts names={["site"]}>
          <SiteMenu links={links} account={account} current={current} className="-mr-2 lg:hidden" />
        </Texts>
      </div>
    </header>
  );
}
