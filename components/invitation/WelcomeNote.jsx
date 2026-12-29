"use client";

import { useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";

import { CopyButton } from "@/components/common/CopyLink";
import { Button } from "@/components/ui/button";
import { closeClasses } from "@/components/ui/overlay";
import { useTranslation } from "@/lib/i18n/Context";
import { whatsappShareUrl } from "@/lib/share";

/**
 * Pour l'invité qui vient de s'inscrire par le lien unique
 * (/invite/<jeton>?welcome=1), une fois l'enveloppe ouverte : cette adresse est
 * désormais son invitation personnelle, il peut la copier ou se l'envoyer sur
 * WhatsApp pour la retrouver.
 *
 * L'enveloppe s'ouvre au toucher : ce mot n'est donc jamais rendu par le
 * serveur, et l'adresse de la page est connue.
 */
export default function WelcomeNote({ eventTitle }) {
  const { t } = useTranslation();
  const w = (key) => t(`invite.welcome.${key}`);
  const [open, setOpen] = useState(true);
  // Sans « ?welcome=1 » : c'est cette adresse que l'invité garde.
  const [url] = useState(() => `${window.location.origin}${window.location.pathname}`);

  // Recharger la page ne doit pas ramener ce mot.
  useEffect(() => {
    window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []);

  if (!open) return null;

  const message = w("whatsapp_message").replace("{title}", eventTitle).replace("{url}", url);

  return (
    <aside
      role="status"
      className="paper plate-lg filet animate-arrive fixed inset-x-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-20 mx-auto max-w-md px-5 pt-4 pb-5 shadow-elevation-3"
    >
      <p className="pr-9 font-semibold text-ink-50">{w("title")}</p>
      <p className="mt-1 text-sm leading-relaxed text-pretty text-ink-300">{w("desc")}</p>
      <div className="mt-3.5 flex flex-wrap gap-2">
        <CopyButton text={url} label={w("copy")} variant="default" size="sm" />
        <Button asChild size="sm" variant="outline">
          <a href={whatsappShareUrl(message)} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden="true" />
            {w("whatsapp")}
          </a>
        </Button>
      </div>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className={`${closeClasses} top-3 right-3`}
      >
        <X aria-hidden="true" />
        <span className="sr-only">{t("common.close")}</span>
      </button>
    </aside>
  );
}
