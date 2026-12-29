import Link from "next/link";
import { ArrowRight } from "lucide-react";

import Scene, { SceneText } from "@/components/home/Scene";

/** Cinquième scène : les invitations papier et les cartes de visite. */
export default function Paper({ t, catalogs }) {
  const c = (key) => t(`home.paper.${key}`);
  const links = [
    catalogs.print && { href: "/stationery", label: c("stationery") },
    catalogs.card && { href: "/business-cards", label: c("business_cards") },
  ].filter(Boolean);

  return (
    <Scene id="paper" className="wide:justify-center">
      <SceneText id="paper" title={c("title")} className="wide:max-w-[min(30rem,38%)]">
        {c("text")}
      </SceneText>
      {links.length > 0 && (
        <ul className="mt-6 flex max-w-[30rem] flex-col border-t border-ink-600 wide:mt-9 wide:w-[38%]">
          {links.map(({ href, label }) => (
            <li key={href} className="border-b border-ink-600">
              <Link
                href={href}
                className="group flex items-center justify-between gap-4 py-4 text-lg text-ink-50 transition-colors hover:text-flame upright:py-3 upright:text-base"
              >
                {label}
                <ArrowRight
                  className="size-5 text-flame transition-transform duration-200 group-hover:translate-x-1"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Scene>
  );
}
