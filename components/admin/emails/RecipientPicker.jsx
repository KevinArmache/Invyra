"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { searchRecipients } from "@/app/actions/campaign";
import { MemberIdentity } from "@/components/admin/team/Member";
import SearchField from "@/components/common/SearchField";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/Context";

/** Pause après la frappe avant de chercher. */
const PAUSE = 250;

/** Un compte peut recevoir l'e-mail : actif et abonné aux nouveautés. */
export function canReceive(user) {
  return Boolean(user && user.marketingEmails && !user.suspended);
}

/**
 * Choix d'une personne de l'équipe à qui écrire, par nom ou adresse. Un compte
 * désabonné ou suspendu reste affiché avec la raison : on comprend pourquoi il
 * ne peut pas être choisi.
 *
 * @param {object|null} props.value     compte choisi
 * @param {(user: object|null) => void} props.onChange
 * @param {string} [props.initialQuery]  recherche de départ
 */
export default function RecipientPicker({ value, onChange, initialQuery = "" }) {
  const { t } = useTranslation();
  const c = (key) => t(`portal.campaigns.person_${key}`);
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState(null); // null : recherche en cours
  const [failed, setFailed] = useState(false);
  const requestRef = useRef(0);

  // Seule la dernière réponse compte : une réponse plus lente ne remplace pas
  // une plus récente.
  useEffect(() => {
    if (value) return;
    const request = ++requestRef.current;
    const timer = setTimeout(async () => {
      const users = await searchRecipients(query).catch(() => null);
      if (request !== requestRef.current) return;
      setFailed(users === null);
      setResults(users ?? []);
    }, PAUSE);
    return () => clearTimeout(timer);
  }, [query, value]);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border border-flame bg-flame/10 px-4 py-3">
        <MemberIdentity user={value} />
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => onChange(null)}
          aria-label={c("remove").replace("{name}", value.name || value.email)}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
    );
  }

  return (
    <div>
      <SearchField
        label={c("search")}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        autoComplete="off"
        className="mb-2.5"
      />
      <ul
        aria-label={c("search")}
        aria-busy={results === null}
        className="max-h-80 min-h-16 divide-y divide-ink-700 overflow-y-auto rounded-md border border-ink-600"
      >
        {results?.length === 0 && (
          <li className="px-4 py-3 text-sm text-ink-400">
            {failed ? t("common.error") : c("none")}
          </li>
        )}
        {results?.map((user) => (
          <li key={user.id}>
            <button
              type="button"
              onClick={() => onChange(user)}
              disabled={!canReceive(user)}
              className="flex w-full cursor-pointer items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-ink-800/60 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            >
              <MemberIdentity user={user} />
              {!canReceive(user) && (
                <span className="shrink-0 text-xs text-ink-400">
                  {c(user.suspended ? "suspended" : "opted_out")}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
