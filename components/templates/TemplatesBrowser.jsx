"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Copy,
  CopyPlus,
  ExternalLink,
  Eye,
  IdCard,
  LayoutTemplate,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Printer,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, StatusBadge } from "@/components/shell/primitives";
import PaginationNav from "@/components/common/PaginationNav";
import CardVotes from "@/components/templates/CardVotes";
import CategoryFilter from "@/components/templates/CategoryFilter";
import InvitationPreview from "@/components/invitation/InvitationPreview";
import PreviewDialog from "@/components/invitation/PreviewDialog";
import ShareTemplateButton from "@/components/templates/ShareTemplateButton";
import TemplateThumbnail from "@/components/invitation/TemplateThumbnail";
import PrintTemplatePreview from "@/components/stationery/PrintTemplatePreview";
import PaperFace from "@/components/stationery/PaperFace";
import { mainPiece, normalizePrintConfig } from "@/lib/print/config";
import { samplePrintEvent } from "@/lib/print/sample";
import { SAMPLE_CARD_EVENT } from "@/lib/cards/sample";
import { SAMPLE_GUEST_QR } from "@/lib/invitation/sample-qr";
import {
  deleteTemplate,
  duplicateTemplate,
  setTemplateFeatured,
} from "@/app/actions/template";
import { useTranslation } from "@/lib/i18n/Context";

const STATUS_LABEL_KEY = {
  draft: "portal.templates.list.status_draft_badge",
  in_progress: "portal.templates.list.status_in_progress_badge",
  completed: "portal.templates.list.status_completed_badge",
};

/** Un modèle réutilisable n'est modifiable que par son auteur ou un admin. */
function canManage(template, currentUser) {
  if (currentUser.role === "admin") return true;
  return template.userId != null && template.userId === currentUser.id;
}

/** La duplication crée un modèle : réservée aux admins (voir duplicateTemplate). */
function canDuplicate(currentUser) {
  return currentUser.role === "admin";
}

/**
 * Un modèle se partage hors du site quand sa page publique existe : publié
 * (terminé) ou mis en avant sur l'accueil (voir getPublicTemplate).
 */
function canShare(template) {
  return template.status === "completed" || Boolean(template.featured);
}

/** Données fictives injectées dans les aperçus de modèles. */
const SAMPLE_EVENT = {
  title: "Soirée d'exemple",
  eventDate: "2027-06-12T00:00:00.000Z",
  location: "Domaine des Cyprès",
  time: "19:00",
  dressCode: "Tenue de soirée",
  contactPhone: "+243 81 000 0000",
};

/** Page publique d'un modèle papier : invitation ou carte de visite. */
function paperPath(medium, id) {
  return medium === "card" ? `/business-cards/${id}` : `/stationery/${id}`;
}

/**
 * Vignette d'un modèle papier (invitation ou carte de visite) : sa face
 * principale, posée sur une table sombre, à l'échelle de la carte.
 */
function PrintThumbnail({ template, medium }) {
  const config = useMemo(() => normalizePrintConfig(template.config), [template.config]);
  const event = useMemo(
    () => (medium === "card" ? SAMPLE_CARD_EVENT : samplePrintEvent(template.category)),
    [medium, template.category],
  );
  const { format } = mainPiece(config);
  if (!format) return null;
  const ratio = format.trim.height / format.trim.width;
  return (
    <div
      className="absolute inset-0 flex items-center justify-center"
      style={{
        background:
          "radial-gradient(80% 70% at 50% 30%, color-mix(in oklch, var(--gold) 9%, var(--ink-850)), var(--ink-900) 75%)",
      }}
    >
      <div
        className="overflow-hidden rounded-[2px] shadow-[0_18px_40px_-14px_rgb(0_0_0/0.75)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-y-1 group-hover:-rotate-[1.5deg]"
        style={{ width: `${Math.min(ratio < 1 ? 82 : 66, 118 / ratio)}%` }}
      >
        <PaperFace config={config} face={format.faces[0]} event={event} animated={false} title={template.name} />
      </div>
    </div>
  );
}

/**
 * Galerie des modèles, une page à la fois. Le serveur filtre (catégorie,
 * recherche) et pagine : ce composant ne fait que refléter l'URL.
 *
 * @param {Array}  props.templates       modèles de la page, avec leurs votes
 *   (voir withVoteCounts)
 * @param {number} props.total           résultats du filtre courant
 * @param {number} props.totalAll        modèles visibles, sans filtre
 * @param {Array}  props.categories      `[{ key, count }]` présentes
 * @param {string} props.activeCategory  "" = toutes
 * @param {"digital"|"print"|"card"} [props.medium]  invitations en ligne,
 *   papier, ou cartes de visite (onglets réservés aux admins, voir
 *   getTemplatesPage)
 */
export default function TemplatesBrowser({
  templates,
  total,
  totalAll,
  page,
  pageCount,
  categories,
  activeCategory,
  query: initialQuery,
  currentUser,
  medium = "digital",
}) {
  // Invitation papier ou carte de visite : même moteur (lib/print/).
  const isPrint = medium === "print" || medium === "card";
  const isCard = medium === "card";
  const { t, locale } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(initialQuery);
  const [preview, setPreview] = useState(null);
  const [isPending, startTransition] = useTransition();
  const [isSearching, startSearch] = useTransition();

  /** URL de la galerie avec ces filtres (page 1 par défaut). */
  function hrefFor({ category = activeCategory, q = initialQuery, page: target = 1 } = {}) {
    const params = new URLSearchParams();
    if (isPrint) params.set("medium", medium);
    if (category) params.set("category", category);
    if (q.trim()) params.set("q", q.trim());
    if (target > 1) params.set("page", String(target));
    const search = params.toString();
    return search ? `${pathname}?${search}` : pathname;
  }

  // L'URL change sans la saisie (réinitialisation, retour arrière) : le
  // champ la suit. Pas quand c'est la saisie elle-même qui l'a changée :
  // on écraserait les lettres tapées pendant la navigation.
  const pushedQuery = useRef(initialQuery);
  useEffect(() => {
    if (initialQuery === pushedQuery.current) return;
    pushedQuery.current = initialQuery;
    setQuery(initialQuery);
  }, [initialQuery]);

  // Recherche : l'URL suit la saisie, après une courte pause (un rendu
  // serveur par mot, pas par lettre).
  useEffect(() => {
    if (query.trim() === pushedQuery.current.trim()) return;
    const timer = setTimeout(() => {
      pushedQuery.current = query.trim();
      startSearch(() => {
        router.replace(hrefFor({ q: query }), { scroll: false });
      });
    }, 350);
    return () => clearTimeout(timer);
    // hrefFor dépend des filtres actuels, relus à chaque appel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function handleFeature(id, featured) {
    startTransition(async () => {
      try {
        await setTemplateFeatured(id, featured);
        toast.success(
          t(
            featured
              ? "portal.templates.list.feature_success"
              : "portal.templates.list.unfeature_success",
          ),
        );
        router.refresh();
      } catch (caught) {
        toast.error(caught.message || t("common.error"));
      }
    });
  }

  function handleDuplicate(id) {
    startTransition(async () => {
      try {
        const copy = await duplicateTemplate(id);
        toast.success(t("portal.templates.list.duplicate_success"));
        router.push(`/dashboard/templates/${copy.id}`);
      } catch (caught) {
        toast.error(caught.message || t("common.error"));
      }
    });
  }

  function handleDelete(id) {
    startTransition(async () => {
      try {
        await deleteTemplate(id);
        toast.success(t("portal.templates.list.delete_success"));
        router.refresh();
      } catch (caught) {
        toast.error(caught.message || t("common.error"));
      }
    });
  }

  // Onglets « Invitations en ligne » / « Papeterie » / « Cartes de visite »,
  // réservés aux admins.
  const tabs =
    currentUser.role === "admin" ? (
      <nav
        aria-label={t("portal.templates.list.medium_label")}
        className="animate-rise mb-6 inline-flex rounded-full border border-border p-1"
        style={{ "--rise-delay": "80ms" }}
      >
        {[
          ["digital", LayoutTemplate],
          ["print", Printer],
          ["card", IdCard],
        ].map(([key, Icon]) => {
          const active = medium === key;
          return (
            <Link
              key={key}
              href={key === "digital" ? pathname : `${pathname}?medium=${key}`}
              aria-current={active ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm transition-colors duration-300 ${
                active ? "bg-gold/15 text-ink-50" : "text-ink-400 hover:text-ink-100"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {t(`portal.templates.list.medium_${key}`)}
            </Link>
          );
        })}
      </nav>
    ) : null;

  if (totalAll === 0) {
    return (
      <>
      {tabs}
      <div className="surface animate-rise rounded-xl" style={{ "--rise-delay": "150ms" }}>
        <EmptyState
          icon={isCard ? IdCard : isPrint ? Printer : LayoutTemplate}
          title={t(
            isCard
              ? "portal.templates.list.no_card_templates"
              : isPrint
                ? "portal.templates.list.no_print_templates"
                : "portal.templates.list.no_templates",
          )}
          description={t(
            isCard
              ? "portal.templates.list.no_card_templates_desc"
              : isPrint
              ? "portal.templates.list.no_print_templates_desc"
              : currentUser.role === "admin"
              ? "portal.templates.list.no_templates_desc_admin"
              : "portal.templates.list.no_templates_desc",
          )}
          action={
            currentUser.role === "admin" && !isPrint ? (
              <Button asChild>
                <Link href="/dashboard/templates/new">
                  <Plus size={18} />
                  {t("portal.templates.list.create_first")}
                </Link>
              </Button>
            ) : undefined
          }
        />
      </div>
      </>
    );
  }

  const dateFormat = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <>
      {tabs}
      <div className="animate-rise mb-6 space-y-4" style={{ "--rise-delay": "120ms" }}>
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("portal.templates.list.search_placeholder")}
            aria-label={t("portal.templates.list.search_placeholder")}
            className="pl-9"
          />
          {isSearching && (
            <Loader2
              className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 animate-spin text-ink-400"
              aria-hidden="true"
            />
          )}
        </div>

        <CategoryFilter
          available={categories.map((category) => category.key)}
          value={activeCategory}
          hrefFor={(key) => hrefFor({ category: key })}
        />
      </div>

      {templates.length === 0 ? (
        <div className="surface animate-scale-in rounded-xl">
          <EmptyState
            icon={Search}
            title={t("common.no_results")}
            description={t("portal.events.list.try_different_search")}
            action={
              <Button variant="outline" asChild>
                <Link href={pathname}>{t("portal.templates.list.reset_filters")}</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <ul
          className={`grid gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
            isSearching ? "opacity-60" : ""
          }`}
        >
          {templates.map((template, index) => {
            const editable = canManage(template, currentUser);
            const duplicable = canDuplicate(currentUser);
            const shareable = canShare(template);

            return (
              <li
                key={template.id}
                data-reveal
                style={{ "--i": index % 4 }}
              >
                <div className="group tilt spotlight surface-interactive flex h-full flex-col overflow-hidden rounded-xl">
                  {/* Vignette : le modèle est rendu à l'échelle réduite, figé,
                      et seulement quand la carte approche de l'écran. */}
                  <div className="relative aspect-3/4 overflow-hidden border-b border-border/60 bg-ink-900">
                    {isPrint ? (
                      <PrintThumbnail template={template} medium={medium} />
                    ) : (
                      <div className="absolute inset-0 origin-top transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]">
                        <TemplateThumbnail
                          template={template.config}
                          event={{ ...SAMPLE_EVENT, title: template.name }}
                          title={template.name}
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setPreview(template)}
                      className="absolute inset-0 flex items-end justify-center bg-linear-to-t from-ink-900/85 via-ink-900/20 to-transparent p-5 opacity-0 transition-opacity duration-500 hover:opacity-100 focus-visible:opacity-100"
                    >
                      <span className="inline-flex translate-y-2 items-center gap-2 rounded-full border border-gold/30 bg-ink-850 px-4 py-2 text-xs tracking-wider text-gold uppercase transition-transform duration-500 group-hover:translate-y-0">
                        <Eye className="h-3.5 w-3.5" />
                        {t("portal.templates.list.preview_btn")}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        status={template.status ?? "draft"}
                        label={t(
                          STATUS_LABEL_KEY[template.status] ??
                            STATUS_LABEL_KEY.draft,
                        )}
                      />
                      {template.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 text-[11px] text-gold">
                          <Star className="h-3 w-3" fill="currentColor" />
                          {t("portal.templates.list.featured_badge")}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3 truncate text-base text-ink-50">
                      {template.name}
                    </h3>

                    <p className="mt-1 truncate text-xs text-ink-400">
                      {template.category && (
                        <>
                          <span className="text-ink-300">
                            {t(`portal.templates.categories.${template.category}`)}
                          </span>
                          <span aria-hidden="true"> · </span>
                        </>
                      )}
                      {dateFormat.format(new Date(template.createdAt))}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p
                        className={`items-center gap-1.5 text-xs text-ink-400 ${isPrint ? "hidden" : "inline-flex"}`}
                        title={t("portal.templates.list.usage_hint")}
                      >
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span data-numeric>
                          {template._count?.eventCopies ?? 0}
                        </span>
                        <span>{t("portal.templates.list.usage_label")}</span>
                      </p>

                      {/* On ne vote que sur un modèle public (voir voteTemplate). */}
                      {shareable && template.votes && (
                        <CardVotes
                          templateId={template.id}
                          initial={template.votes}
                          isAuthenticated
                        />
                      )}
                    </div>

                    {(editable || duplicable || shareable) && (
                      <div className="mt-4 flex items-center gap-1 border-t border-border/60 pt-3">
                        {shareable && (
                          <ShareTemplateButton
                            template={{ id: template.id, name: template.name }}
                            path={isPrint ? paperPath(medium, template.id) : undefined}
                            align="start"
                          />
                        )}

                        {editable && (
                          <Button
                            variant="ghost"
                            size="icon"
                            asChild
                            className="h-8 w-8 text-ink-400 hover:text-ink-50"
                          >
                            <Link
                              href={`/dashboard/templates/${template.id}`}
                              aria-label={t("portal.templates.list.edit_btn")}
                              title={t("portal.templates.list.edit_btn")}
                            >
                              <Pencil size={15} />
                            </Link>
                          </Button>
                        )}

                        {duplicable && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDuplicate(template.id)}
                            disabled={isPending}
                            className="h-8 w-8 text-ink-400 hover:text-ink-50"
                            aria-label={t("portal.templates.list.duplicate_btn")}
                            title={t("portal.templates.list.duplicate_btn")}
                          >
                            <CopyPlus size={15} />
                          </Button>
                        )}

                        {currentUser.role === "admin" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              handleFeature(template.id, !template.featured)
                            }
                            disabled={isPending}
                            aria-pressed={Boolean(template.featured)}
                            className={`h-8 w-8 ${
                              template.featured
                                ? "text-gold hover:text-gold-bright"
                                : "text-ink-400 hover:text-ink-50"
                            }`}
                            aria-label={t(
                              template.featured
                                ? "portal.templates.list.unfeature_btn"
                                : "portal.templates.list.feature_btn",
                            )}
                            title={t(
                              template.featured
                                ? "portal.templates.list.unfeature_btn"
                                : "portal.templates.list.feature_btn",
                            )}
                          >
                            <Star
                              size={15}
                              fill={template.featured ? "currentColor" : "none"}
                            />
                          </Button>
                        )}

                        {currentUser.role === "admin" && shareable && !isPrint && (
                          <Button
                            variant="ghost"
                            size="icon"
                            asChild
                            className="h-8 w-8 text-ink-400 hover:text-ink-50"
                          >
                            <Link
                              href={`/admin/emails/new?template=${template.id}`}
                              aria-label={t("portal.templates.list.announce_btn")}
                              title={t("portal.templates.list.announce_btn")}
                            >
                              <Mail size={15} />
                            </Link>
                          </Button>
                        )}

                        {editable && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="ml-auto h-8 w-8 text-ink-400 hover:bg-destructive/10 hover:text-destructive"
                                aria-label={t("portal.events.list.delete_btn")}
                              >
                                <Trash2 size={15} />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  {t("portal.events.list.delete_btn")} «{" "}
                                  {template.name} » ?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  {t("portal.templates.list.delete_confirm")}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel disabled={isPending}>
                                  {t("common.cancel")}
                                </AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={(clickEvent) => {
                                    clickEvent.preventDefault();
                                    handleDelete(template.id);
                                  }}
                                  disabled={isPending}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  {isPending && (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  )}
                                  {t("portal.events.list.delete_btn")}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <PaginationNav
        page={page}
        pageCount={pageCount}
        hrefFor={(target) => hrefFor({ page: target })}
      />
      {pageCount > 1 && (
        <p className="mt-3 text-center text-xs text-ink-400">
          <span data-numeric>{total}</span>{" "}
          {t("portal.templates.pagination.results")}
        </p>
      )}

      {isPrint ? (
        <PrintTemplatePreview
          template={preview}
          medium={medium}
          onOpenChange={(open) => !open && setPreview(null)}
          canShare={Boolean(preview && canShare(preview))}
        />
      ) : (
      <PreviewDialog
        open={Boolean(preview)}
        onOpenChange={(open) => !open && setPreview(null)}
        title={preview?.name ?? t("portal.templates.list.preview_btn")}
        subtitle={t("public_template.sample_note")}
        actions={
          preview &&
          canShare(preview) && (
            <>
              <ShareTemplateButton
                template={{ id: preview.id, name: preview.name }}
              />
              <Button
                variant="ghost"
                size="icon"
                asChild
                className="h-8 w-8 text-ink-400 hover:text-gold"
              >
                <Link
                  href={`/templates/${preview.id}`}
                  target="_blank"
                  aria-label={t("public_template.open_page")}
                  title={t("public_template.open_page")}
                >
                  <ExternalLink size={15} />
                </Link>
              </Button>
            </>
          )
        }
      >
        {/* Aperçu vivant : le script tourne (effets, compte à rebours,
            réponse RSVP simulée). Rien n'est envoyé : aucune page n'écoute
            les réponses ici. */}
        {preview && (
          <InvitationPreview
            template={preview.config}
            event={{ ...SAMPLE_EVENT, title: preview.name }}
            guestName="Marie Dupont"
            guestQr={SAMPLE_GUEST_QR}
          />
        )}
      </PreviewDialog>
      )}
    </>
  );
}
