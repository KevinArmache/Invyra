import Link from "next/link";
import { ArrowLeft, ArrowRight, MessageCircle } from "lucide-react";

import InvitationPreview from "@/components/invitation/InvitationPreview";
import ShareTemplateButton from "@/components/templates/ShareTemplateButton";
import { Button } from "@/components/ui/button";
import { SAMPLE_GUEST_QR } from "@/lib/invitation/sample-qr";
import { SITE_URL, whatsappLink } from "@/lib/site";

/**
 * Page publique d'un modèle, celle qu'ouvre un lien partagé : l'invitation en
 * plein écran, telle qu'un invité la recevrait (écran d'ouverture compris),
 * sous une barre fine. Un visiteur y demande ce modèle ; l'équipe crée
 * directement un événement avec.
 *
 * L'invitation reste rendue dans l'iframe isolée d'InvitationPreview : un
 * modèle contient du code, c'est cette isolation qui protège la page.
 *
 * @param {object} props.event      événement fictif (daté dans le futur)
 * @param {string} props.background couleur de fond du modèle
 * @param {string} [props.categoryLabel]
 * @param {boolean} props.canCreate  droit de créer un événement
 * @param {(key: string) => string} props.t
 */
export default function PublicTemplateView({
  template,
  event,
  background,
  categoryLabel,
  canCreate,
  t,
}) {
  const p = (key) => t(`public_template.${key}`).replace("{name}", template.name);
  const share = { id: template.id, name: template.name };
  const order = whatsappLink(
    p("order_message").replace("{url}", `${SITE_URL}/templates/${template.id}`),
  );

  return (
    <div className="flex h-dvh flex-col">
      <header
        className="relative z-10 flex shrink-0 items-center gap-2 border-b border-ink-700 bg-ink-950 px-2 pb-2.5 sm:gap-3 sm:px-5 sm:pb-3"
        style={{ paddingTop: "max(0.625rem, env(safe-area-inset-top, 0px))" }}
      >
        <Button asChild variant="ghost" size="icon" className="shrink-0">
          <Link href="/templates" aria-label={p("all")}>
            <ArrowLeft aria-hidden="true" />
          </Link>
        </Button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate font-sans text-base leading-snug font-medium text-ink-50">
            {template.name}
          </h1>
          {categoryLabel && <p className="truncate text-xs text-ink-400">{categoryLabel}</p>}
        </div>

        <ShareTemplateButton template={share} className="sm:hidden" />
        <ShareTemplateButton template={share} variant="button" className="hidden sm:inline-flex" />

        <Button asChild className="shrink-0">
          {canCreate ? (
            <Link href={`/dashboard/events/new?template=${template.id}`}>
              <span className="sm:hidden">{p("use_short")}</span>
              <span className="hidden sm:inline">{p("use")}</span>
              <ArrowRight aria-hidden="true" />
            </Link>
          ) : (
            <a href={order} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden="true" />
              <span className="sm:hidden">{p("order_short")}</span>
              <span className="hidden sm:inline">{p("order")}</span>
            </a>
          )}
        </Button>
      </header>

      <main id="main" className="relative min-h-0 flex-1" style={{ background }}>
        <div className="absolute inset-0">
          <InvitationPreview
            template={template.config}
            event={event}
            guestName={t("common.sample_guest")}
            guestQr={SAMPLE_GUEST_QR}
            title={template.name}
          />
        </div>
      </main>
    </div>
  );
}
