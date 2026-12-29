"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Fenêtre d'aperçu d'une invitation (modèle de la galerie, invitation d'un
 * événement).
 *
 * Sur téléphone elle occupe tout l'écran, comme l'invitation que recevra
 * l'invité ; sur grand écran, c'est un panneau haut et étroit, à la largeur
 * d'un écran de téléphone. Une barre en tête porte le nom, les actions
 * (partage, page publique) et la fermeture.
 *
 * @param {React.ReactNode} props.actions  boutons ajoutés avant la fermeture
 * @param {React.ReactNode} props.children l'aperçu, qui remplit le corps
 */
export default function PreviewDialog({ open, onOpenChange, title, subtitle, actions, children }) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        {...(subtitle ? {} : { "aria-describedby": undefined })}
        className="flex h-dvh max-h-dvh max-w-none flex-col gap-0 overflow-hidden p-0 max-sm:rounded-none max-sm:border-0 sm:h-[min(92dvh,58rem)] sm:max-w-[38rem] sm:p-0"
      >
        <div
          className="flex shrink-0 items-center gap-1 border-b border-ink-700 pr-3 pb-3 pl-5 sm:pr-4 sm:pl-6"
          style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top, 0px))" }}
        >
          <div className="min-w-0 flex-1">
            <DialogTitle className="truncate pr-0 font-sans text-base leading-snug font-semibold tracking-normal">
              {title}
            </DialogTitle>
            {subtitle && (
              <DialogDescription className="mt-0.5 truncate text-xs text-ink-400">
                {subtitle}
              </DialogDescription>
            )}
          </div>
          {actions}
          <DialogClose asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t("common.close")}>
              <X className="size-5" aria-hidden="true" />
            </Button>
          </DialogClose>
        </div>

        <div className="relative min-h-0 flex-1 bg-ink-950">
          <div className="absolute inset-0">{children}</div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
