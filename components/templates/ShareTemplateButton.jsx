"use client";

import { useState } from "react";
import { Link2, Mail, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";

import { useCopy } from "@/components/common/CopyLink";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/lib/i18n/Context";
import { whatsappShareUrl } from "@/lib/share";

/**
 * Partage d'un modèle hors du site : le lien mène à sa page publique, où
 * n'importe qui peut l'ouvrir sans compte.
 *
 * Sur téléphone, « Partager… » ouvre la feuille de partage du système
 * (Messages, WhatsApp, Instagram…). Partout, le lien se copie ou part
 * directement par WhatsApp ou par e-mail.
 *
 * Le lien est construit au clic, avec l'origine de la page : il vaut en
 * local comme en production, et rien ne dépend du rendu serveur.
 *
 * N'affichez ce bouton que pour un modèle publié (voir isPublished) : la page
 * publique refuse les autres.
 *
 * @param {{ id: string, name: string }} props.template
 * @param {"icon"|"button"} [props.variant]
 * @param {string} [props.path]  page publique, si ce n'est pas /templates/[id]
 */
export default function ShareTemplateButton({
  template,
  path = `/templates/${template.id}`,
  variant = "icon",
  align = "end",
  className = "",
}) {
  const { t } = useTranslation();
  const [, copy] = useCopy();
  const [canShareNatively, setCanShareNatively] = useState(false);

  const named = (key) => t(`share.${key}`).replace("{name}", template.name);
  const link = () => `${window.location.origin}${path}`;

  async function shareNatively() {
    try {
      await navigator.share({ title: template.name, text: named("message"), url: link() });
    } catch {
      // Feuille de partage refermée sans choix : rien à signaler.
    }
  }

  async function copyLink() {
    if (await copy(link())) toast.success(t("share.copied"));
  }

  function shareOnWhatsApp() {
    window.open(
      whatsappShareUrl(`${named("message")} ${link()}`),
      "_blank",
      "noopener,noreferrer",
    );
  }

  function shareByEmail() {
    const subject = encodeURIComponent(named("email_subject"));
    const body = encodeURIComponent(`${named("message")}\n\n${link()}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  }

  const actions = [
    canShareNatively && { key: "native", icon: Share2, run: shareNatively },
    { key: "copy", icon: Link2, run: copyLink },
    { key: "whatsapp", icon: MessageCircle, run: shareOnWhatsApp },
    { key: "email", icon: Mail, run: shareByEmail },
  ].filter(Boolean);

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) setCanShareNatively(typeof navigator.share === "function");
      }}
    >
      <DropdownMenuTrigger asChild>
        {variant === "icon" ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={named("button_label")}
            className={className}
          >
            <Share2 aria-hidden="true" />
          </Button>
        ) : (
          <Button variant="outline" className={className}>
            <Share2 aria-hidden="true" />
            {t("share.button")}
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align}>
        {actions.map(({ key, icon: Icon, run }) => (
          <DropdownMenuItem key={key} onSelect={run}>
            <Icon aria-hidden="true" />
            {t(`share.${key}`)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
