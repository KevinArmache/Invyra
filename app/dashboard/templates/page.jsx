import Link from "next/link";
import { Plus } from "lucide-react";

import { getTemplatesPage } from "@/app/actions/template";
import { requireAuth } from "@/app/actions/auth";
import { getTranslations } from "@/lib/i18n/server";
import { withVoteCounts } from "@/lib/templates/feedback";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shell/primitives";
import TemplatesBrowser from "@/components/templates/TemplatesBrowser";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.templates.list.title") };
}

/**
 * Galerie des modèles, paginée. Filtre et recherche vivent dans l'URL
 * (?category=wedding&q=…&page=2) : un lien ou un retour arrière retrouve la
 * même vue, et seul le serveur trie les modèles.
 */
export default async function TemplatesPage({ searchParams }) {
  const session = await requireAuth();
  const can = session.permissions;
  const { page, category, q, medium } = await searchParams;
  const [result, { t }] = await Promise.all([
    getTemplatesPage({ page, category, query: q, medium }),
    getTranslations(),
  ]);
  // Votes des cartes, comme sur la collection publique.
  const templates = await withVoteCounts(result.templates, session);

  return (
    <>
      <PageHeader
        title={t("portal.templates.list.title")}
        subtitle={t(
          can["template.manage"]
            ? "portal.templates.list.subtitle_admin"
            : "portal.templates.list.subtitle",
        )}
        action={
          can["template.manage"] && result.medium !== "print" ? (
            <Button asChild size="lg" className="group">
              <Link href="/dashboard/templates/new">
                <Plus size={18} className="transition-transform duration-300 group-hover:rotate-90" />
                {t("portal.templates.list.new_btn")}
              </Link>
            </Button>
          ) : undefined
        }
      />

      <TemplatesBrowser
        {...result}
        templates={templates}
        activeCategory={typeof category === "string" ? category : ""}
        query={typeof q === "string" ? q : ""}
        can={can}
        medium={result.medium}
      />
    </>
  );
}
