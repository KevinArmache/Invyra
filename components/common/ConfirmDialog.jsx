"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Demande confirmation d'un geste qui ne se rattrape pas, puis attend la fin
 * de `onConfirm` avant de fermer. Pour un bouton isolé, voir ConfirmButton.
 *
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {string} props.title         la question, qui nomme ce qui est visé
 * @param {string} props.description   ce qui va se passer
 * @param {string} props.confirmLabel  le verbe de l'action
 * @param {boolean} [props.destructive]
 * @param {() => Promise<unknown>} props.onConfirm  `false` garde la fenêtre
 *   ouverte, pour réessayer
 */
export default function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel,
  destructive = false,
  onConfirm,
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  // Le texte reste celui de la question pendant que la fenêtre se referme :
  // l'appelant a souvent déjà oublié de qui il s'agissait.
  const [shown, setShown] = useState({ title, description, confirmLabel, destructive });
  if (
    open &&
    (shown.title !== title ||
      shown.description !== description ||
      shown.confirmLabel !== confirmLabel ||
      shown.destructive !== destructive)
  ) {
    setShown({ title, description, confirmLabel, destructive });
  }

  async function handleConfirm(event) {
    event.preventDefault();
    setBusy(true);
    try {
      if ((await onConfirm()) !== false) onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-break-word">{shown.title}</AlertDialogTitle>
          <AlertDialogDescription>{shown.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{t("common.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant={shown.destructive ? "destructive" : "default"}
            disabled={busy}
            onClick={handleConfirm}
          >
            {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
            {shown.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
