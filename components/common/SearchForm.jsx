import Form from "next/form";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getTranslations } from "@/lib/i18n/server";

/**
 * Recherche d'une liste paginée en base : le texte part dans l'adresse
 * (`?q=`), la page le lit et interroge le serveur. Une nouvelle recherche
 * repart de la première page.
 *
 * @param {string} props.action  chemin de la liste
 * @param {string} props.query   recherche en cours
 * @param {string} props.label   ce que l'on peut chercher
 */
export default async function SearchForm({ action, query, label }) {
  const { t } = await getTranslations();

  return (
    <Form
      action={action}
      role="search"
      className="animate-rise mb-6 flex max-w-xl gap-2"
      style={{ "--rise-delay": "100ms" }}
    >
      <div className="relative min-w-0 flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <Input
          // Recréé quand la recherche change : le champ suit le retour arrière.
          key={query}
          type="search"
          name="q"
          defaultValue={query}
          maxLength={100}
          placeholder={label}
          aria-label={label}
          className="pl-9"
        />
      </div>
      <Button type="submit" variant="outline">
        {t("common.search_submit")}
      </Button>
    </Form>
  );
}
