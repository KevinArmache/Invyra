import BrandMark from "@/components/common/BrandMark";
import SiteLinks, { Copyright } from "@/components/site/SiteLinks";

/** Bas des pages publiques. L'accueil a le sien, autour du lotus (home/Finale). */
export default function SiteFooter() {
  return (
    <footer className="border-t border-ink-700">
      <div className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-x-12 gap-y-7 px-5 py-10 sm:px-8 lg:px-14">
        <BrandMark href="/" size="sm" />
        <SiteLinks />
        <Copyright />
      </div>
    </footer>
  );
}
