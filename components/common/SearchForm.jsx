"use client";

import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import SearchField from "@/components/common/SearchField";

/** Pause après la frappe avant de chercher : un rendu par mot, pas par lettre. */
const PAUSE = 350;

/**
 * Recherche d'une liste paginée en base : l'adresse suit la saisie (`?q=`), la
 * page la lit et interroge le serveur. Une nouvelle recherche repart de la
 * première page. Entrée cherche tout de suite, et le formulaire fonctionne
 * aussi sans JavaScript.
 *
 * @param {string} props.action  chemin de la liste
 * @param {string} props.query   recherche en cours
 * @param {string} props.label   ce que l'on peut chercher
 * @param {Record<string, string>} [props.keep]  filtres à garder dans l'adresse
 */
export default function SearchForm({ action, query, label, keep = {}, className = "" }) {
  const router = useRouter();
  const [value, setValue] = useState(query);
  const [isSearching, startSearch] = useTransition();

  // Dernière recherche partie d'ici. Si l'adresse change sans elle (filtre
  // effacé, retour arrière), le champ suit ; sinon on écraserait les lettres
  // tapées pendant la navigation.
  const sent = useRef(query);
  useEffect(() => {
    if (query === sent.current) return;
    sent.current = query;
    setValue(query);
  }, [query]);

  function search(next) {
    if (next === sent.current) return;
    sent.current = next;
    const params = new URLSearchParams(
      Object.entries({ ...keep, q: next }).filter(([, kept]) => kept),
    ).toString();
    startSearch(() => router.replace(params ? `${action}?${params}` : action, { scroll: false }));
  }

  const searchAfterPause = useEffectEvent(() => search(value.trim()));
  useEffect(() => {
    const timer = setTimeout(searchAfterPause, PAUSE);
    return () => clearTimeout(timer);
  }, [value]);

  return (
    <form
      action={action}
      role="search"
      className={`relative w-full max-w-md ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        search(value.trim());
      }}
    >
      {Object.entries(keep).map(
        ([name, kept]) => kept && <input key={name} type="hidden" name={name} value={kept} />,
      )}
      <SearchField
        name="q"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={100}
        label={label}
        autoComplete="off"
      />
      {isSearching && (
        <Loader2
          className="absolute top-1/2 right-10 size-4 -translate-y-1/2 animate-spin text-ink-400"
          aria-hidden="true"
        />
      )}
    </form>
  );
}
