import Link from "next/link";

import Scene from "@/components/home/Scene";
import SceneSwitch from "@/components/home/SceneSwitch";
import SiteLinks, { Copyright } from "@/components/site/SiteLinks";
import { Button } from "@/components/ui/button";

/**
 * Dernière scène : vues d'en haut, les bougies dessinent le lotus. Le pied de
 * page prend place dessous.
 */
export default function Finale({ t }) {
  const c = (key) => t(`home.lotus.${key}`);
  return (
    <Scene id="lotus" className="justify-end pt-[52svh] upright:pb-7 [@media(max-height:539px)]:pt-[100svh]">
      <div data-in="0.3 0.55" className="mx-auto max-w-3xl text-center">
        <h2 id="lotus-title" className="display-3 text-ink-50">
          {c("title")}
        </h2>
        <p className="mt-2 text-base leading-relaxed text-pretty text-ink-100 wide:mt-3">{c("text")}</p>
        <Button asChild size="lg" className="mt-5 wide:mt-6">
          <Link href="#request">{c("cta")}</Link>
        </Button>
      </div>
      <footer
        data-in="0.55 0.8"
        className="mt-7 grid grid-cols-[1fr_auto] items-center gap-x-12 gap-y-4 border-t border-ink-700 pt-5 wide:mt-10 wide:pt-6"
      >
        <SiteLinks className="upright:col-span-2" />
        <Copyright className="wide:row-start-2" />
        <SceneSwitch className="wide:row-span-2" />
      </footer>
    </Scene>
  );
}
