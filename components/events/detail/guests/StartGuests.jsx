"use client";

import { Link2, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Premier choix, tant que l'événement n'a aucun invité : une liste de noms,
 * ou un lien unique. Un événement utilise l'un ou l'autre.
 *
 * @param {(mode: "list" | "link") => void} props.onChoose
 */
export default function StartGuests({ onChoose }) {
  const { t } = useTranslation();
  const s = (key) => t(`portal.events.details.guests.start.${key}`);

  return (
    <section aria-labelledby="guests-start" className="surface lit [--lit-x:25%]">
      <h2 id="guests-start" className="display-4 px-6 pt-8 text-ink-50 sm:px-9">
        {s("title")}
      </h2>
      <div className="mt-7 grid border-t border-ink-700 md:grid-cols-2">
        <div className="grid content-start justify-items-start gap-3 p-6 sm:p-9">
          <h3 className="text-lg text-ink-50">{s("list_title")}</h3>
          <p className="max-w-md leading-relaxed text-ink-300">{s("list_desc")}</p>
          <Button className="mt-3" onClick={() => onChoose("list")}>
            <UserPlus aria-hidden="true" />
            {s("list_action")}
          </Button>
        </div>
        <div className="grid content-start justify-items-start gap-3 border-t border-ink-700 p-6 sm:p-9 md:border-t-0 md:border-l">
          <h3 className="text-lg text-ink-50">{s("link_title")}</h3>
          <p className="max-w-md leading-relaxed text-ink-300">{s("link_desc")}</p>
          <Button className="mt-3" variant="outline" onClick={() => onChoose("link")}>
            <Link2 aria-hidden="true" />
            {s("link_action")}
          </Button>
        </div>
      </div>
      <p className="border-t border-ink-700 px-6 py-4 text-sm text-ink-400 sm:px-9">{s("hint")}</p>
    </section>
  );
}
