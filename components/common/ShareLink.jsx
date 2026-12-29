"use client";

import { ExternalLink, MessageCircle, RefreshCw } from "lucide-react";

import ConfirmButton from "@/components/common/ConfirmButton";
import CopyLink from "@/components/common/CopyLink";
import { Button } from "@/components/ui/button";
import { whatsappShareUrl } from "@/lib/share";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Un lien secret que l'hôte partage : invitation, liste des invités, accueil
 * le jour J. On le copie, on l'envoie sur WhatsApp, on l'ouvre pour vérifier,
 * et on le remplace s'il a trop circulé.
 *
 * @param {string} props.url
 * @param {string} props.label         ce qu'ouvre le lien
 * @param {string} props.whatsappText  message prêt, lien compris
 * @param {{ title: string, description: string, onConfirm: () => Promise<void> }} [props.regenerate]
 * @param {boolean} [props.disabled]
 * @param {React.ReactNode} [props.children]  autres actions, à la suite
 */
export default function ShareLink({
  url,
  label,
  whatsappText,
  regenerate,
  disabled = false,
  children,
}) {
  const { t } = useTranslation();

  return (
    <div className="grid min-w-0 gap-2.5">
      <CopyLink url={url} label={label} />
      <div className="flex flex-wrap gap-x-1 gap-y-2">
        <Button size="sm" variant="ghost" asChild>
          <a href={whatsappShareUrl(whatsappText)} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden="true" />
            WhatsApp
          </a>
        </Button>
        <Button size="sm" variant="ghost" asChild>
          <a href={url} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" />
            {t("common.open")}
          </a>
        </Button>
        {regenerate && (
          <ConfirmButton
            title={regenerate.title}
            description={regenerate.description}
            confirmLabel={t("common.replace_link")}
            onConfirm={regenerate.onConfirm}
          >
            <Button size="sm" variant="ghost" disabled={disabled}>
              <RefreshCw aria-hidden="true" />
              {t("common.replace_link")}
            </Button>
          </ConfirmButton>
        )}
        {children}
      </div>
    </div>
  );
}
