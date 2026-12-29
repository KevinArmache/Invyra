"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { deleteEvent } from "@/app/actions/event";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Suppression d'un événement, derrière une confirmation qui le nomme : dans
 * une liste, on voit ainsi lequel va disparaître.
 *
 * @param {{ id: string, title: string } | null} props.event  à supprimer ;
 *   null ferme la fenêtre
 * @param {() => void} props.onClose
 * @param {() => void} [props.onDeleted]  où aller ensuite, depuis la fiche de
 *   l'événement supprimé ; sans lui, la liste affichée est relue sur place
 */
export default function DeleteEventDialog({ event, onClose, onDeleted }) {
  const { t } = useTranslation();
  const router = useRouter();
  const act = useAction();

  async function handleConfirm() {
    if (!(await act(() => deleteEvent(event.id)))) return false;
    toast.success(t("portal.events.details.actions.event_deleted"));
    if (onDeleted) onDeleted();
    else router.refresh();
  }

  return (
    <ConfirmDialog
      open={Boolean(event)}
      onClose={onClose}
      title={t("portal.events.list.delete_title").replace("{title}", event?.title ?? "")}
      description={t("portal.events.list.delete_confirm")}
      confirmLabel={t("portal.events.list.delete_btn")}
      destructive
      onConfirm={handleConfirm}
    />
  );
}
