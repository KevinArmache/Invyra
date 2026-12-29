"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus } from "lucide-react";
import { toast } from "sonner";

import { deleteTemplate, duplicateTemplate, setTemplateFeatured } from "@/app/actions/template";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import PaginationNav from "@/components/common/PaginationNav";
import InvitationPreview from "@/components/invitation/InvitationPreview";
import PreviewDialog from "@/components/invitation/PreviewDialog";
import { EmptyState } from "@/components/shell/primitives";
import PrintTemplatePreview from "@/components/stationery/PrintTemplatePreview";
import ShareTemplateButton from "@/components/templates/ShareTemplateButton";
import TemplateCard from "@/components/templates/TemplateCard";
import TemplateMenu from "@/components/templates/TemplateMenu";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";
import { SAMPLE_GUEST_QR } from "@/lib/invitation/sample-qr";
import { publicTemplatePath } from "@/lib/catalog/mediums";
import { isPublished, templatesHref } from "@/lib/templates/gallery";
import { SAMPLE_EVENT } from "@/lib/templates/sample-event";

/** Ce qui manque, selon le support et les droits. */
const EMPTY_KEYS = {
  digital: ["no_templates", "no_templates_desc"],
  print: ["no_print_templates", "no_paper_templates_desc"],
  card: ["no_card_templates", "no_paper_templates_desc"],
};

/**
 * Une page de la galerie, déjà filtrée par le serveur (voir getTemplatesPage).
 * Ce composant ne garde que l'aperçu ouvert et le modèle à supprimer.
 *
 * @param {Array}  props.templates  modèles de la page
 * @param {object} props.list       support, catégorie, recherche et page
 * @param {boolean} props.isFiltered  des modèles existent hors de ce filtre
 * @param {Record<string, boolean>} props.can  droits de la personne connectée.
 *   Modifier, dupliquer, mettre en avant ou supprimer un modèle demande
 *   « template.manage » ; sans lui, on personnalise la copie de l'événement
 */
export default function TemplatesBrowser({ templates, list, pageCount, isFiltered, can }) {
  const { t } = useTranslation();
  const l = (key) => t(`portal.templates.list.${key}`);
  const router = useRouter();
  const act = useAction();
  const [preview, setPreview] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [isPending, startTransition] = useTransition();
  const { medium } = list;
  const isPaper = medium !== "digital";

  function handleFeature({ id, featured }) {
    startTransition(async () => {
      if (!(await act(() => setTemplateFeatured(id, !featured)))) return;
      toast.success(l(featured ? "unfeature_success" : "feature_success"));
      router.refresh();
    });
  }

  function handleDuplicate({ id }) {
    startTransition(async () => {
      const copy = await act(() => duplicateTemplate(id));
      if (!copy) return;
      toast.success(l("duplicate_success"));
      router.push(`/dashboard/templates/${copy.id}`);
    });
  }

  async function handleDelete() {
    if (!(await act(() => deleteTemplate(toDelete.id)))) return false;
    toast.success(l("delete_success"));
    router.refresh();
  }

  if (templates.length === 0) {
    const [title, description] = EMPTY_KEYS[medium];
    return (
      <div className="surface">
        {isFiltered ? (
          <EmptyState
            title={t("common.no_results")}
            description={t("portal.events.list.try_different_search")}
            action={
              <Button variant="outline" asChild>
                <Link href={templatesHref({ medium })}>{l("reset_filters")}</Link>
              </Button>
            }
          />
        ) : (
          <EmptyState
            title={l(title)}
            description={l(description)}
            action={
              can["template.manage"] &&
              !isPaper && (
                <Button asChild>
                  <Link href="/dashboard/templates/new">
                    <Plus aria-hidden="true" />
                    {l("new_btn")}
                  </Link>
                </Button>
              )
            }
          />
        )}
      </div>
    );
  }

  return (
    <>
      <ul className="-mb-9 grid grid-cols-2 gap-x-4 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
        {templates.map((template) => (
          <li key={template.id} className="row-span-3 mb-9 grid grid-rows-subgrid">
            <TemplateCard
              template={template}
              medium={medium}
              onPreview={setPreview}
              menu={
                <TemplateMenu
                  template={template}
                  medium={medium}
                  can={can}
                  disabled={isPending}
                  onDuplicate={handleDuplicate}
                  onFeature={handleFeature}
                  onDelete={setToDelete}
                />
              }
            />
          </li>
        ))}
      </ul>

      <PaginationNav
        page={list.page}
        pageCount={pageCount}
        hrefFor={(page) => templatesHref({ ...list, page })}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title={l("delete_title").replace("{name}", toDelete?.name ?? "")}
        description={l("delete_confirm")}
        confirmLabel={l("delete_btn")}
        destructive
        onConfirm={handleDelete}
      />

      {isPaper ? (
        <PrintTemplatePreview
          template={preview}
          medium={medium}
          onOpenChange={(open) => !open && setPreview(null)}
          canShare={Boolean(preview && isPublished(preview))}
          canDownloadFiles={can["stationery.files"]}
        />
      ) : (
        <PreviewDialog
          open={Boolean(preview)}
          onOpenChange={(open) => !open && setPreview(null)}
          title={preview?.name ?? ""}
          subtitle={t("public_template.sample_note")}
          actions={
            preview &&
            isPublished(preview) && (
              <>
                <ShareTemplateButton template={preview} />
                <Button variant="ghost" size="icon-sm" asChild>
                  <Link
                    href={publicTemplatePath(medium, preview.id)}
                    target="_blank"
                    aria-label={t("public_template.open_page")}
                    title={t("public_template.open_page")}
                  >
                    <ExternalLink aria-hidden="true" />
                  </Link>
                </Button>
              </>
            )
          }
        >
          {/* Aperçu vivant : le script tourne (effets, compte à rebours,
              réponse simulée). Rien n'est envoyé : aucune page n'écoute les
              réponses ici. */}
          {preview && (
            <InvitationPreview
              template={preview.config}
              event={{ ...SAMPLE_EVENT, title: preview.name }}
              guestName={t("common.sample_guest")}
              guestQr={SAMPLE_GUEST_QR}
            />
          )}
        </PreviewDialog>
      )}
    </>
  );
}
