import Link from "next/link";
import { Plus } from "lucide-react";

import { requireAuth } from "@/app/actions/auth";
import { getTemplatesPage } from "@/app/actions/template";
import Choices from "@/components/common/Choices";
import LinkTabs from "@/components/common/LinkTabs";
import SearchForm from "@/components/common/SearchForm";
import { PageHeader } from "@/components/shell/primitives";
import TemplatesBrowser from "@/components/templates/TemplatesBrowser";
import { Button } from "@/components/ui/button";
import { getTranslations } from "@/lib/i18n/server";
import { TEMPLATE_CATEGORIES } from "@/lib/templates/categories";
import { TEMPLATE_MEDIUMS, templatesHref } from "@/lib/templates/gallery";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return { title: t("portal.templates.list.title") };
}

/**
 * Galerie des modèles, paginée. Support, filtre et recherche vivent dans
 * l'adresse : un lien ou un retour arrière retrouve la même vue, et seul le
 * serveur trie les modèles.
 */
export default async function TemplatesPage({ searchParams }) {
  const { permissions: can } = await requireAuth();
  const params = await searchParams;
  const [{ templates, categories, totalAll, pageCount, ...list }, { t }] = await Promise.all([
    getTemplatesPage({
      page: params.page,
      category: params.category,
      query: params.q,
      medium: params.medium,
    }),
    getTranslations(),
  ]);

  // « Tous », puis les catégories qui ont au moins un modèle.
  const counts = new Map(categories.map(({ key, count }) => [key, count]));
  const filters = ["", ...TEMPLATE_CATEGORIES.filter((key) => counts.has(key))].map((key) => ({
    value: key,
    label: t(`common.categories.${key || "all"}`),
    count: key ? counts.get(key) : totalAll,
    href: templatesHref({ ...list, category: key, page: 1 }),
  }));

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
          can["template.manage"] &&
          list.medium === "digital" && (
            <Button asChild size="lg">
              <Link href="/dashboard/templates/new">
                <Plus aria-hidden="true" />
                {t("portal.templates.list.new_btn")}
              </Link>
            </Button>
          )
        }
      />

      {can["template.manage"] && (
        <LinkTabs
          label={t("portal.templates.list.medium_label")}
          className="mb-8"
          items={TEMPLATE_MEDIUMS.map((medium) => ({
            href: templatesHref({ medium }),
            label: t(`portal.templates.list.medium_${medium}`),
            active: medium === list.medium,
          }))}
        />
      )}

      {totalAll > 0 && (
        <div className="mb-8 space-y-4">
          <SearchForm
            action="/dashboard/templates"
            query={list.query}
            label={t("portal.templates.list.search_placeholder")}
            keep={{
              medium: list.medium === "digital" ? "" : list.medium,
              category: list.category,
            }}
          />
          {filters.length > 1 && (
            <Choices
              label={t("common.categories.label")}
              options={filters}
              value={list.category}
              scroll
            />
          )}
        </div>
      )}

      <TemplatesBrowser
        templates={templates}
        list={list}
        pageCount={pageCount}
        isFiltered={totalAll > 0}
        can={can}
      />
    </>
  );
}
