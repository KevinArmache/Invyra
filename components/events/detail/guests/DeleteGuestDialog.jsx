"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { deleteGuest } from "@/app/actions/guest";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";

/** @param {object | null} props.guest  null ferme la fenêtre */
export default function DeleteGuestDialog({ guest, onClose }) {
  const { t } = useTranslation();
  const g = (key) => t(`portal.events.details.guests.${key}`);
  const router = useRouter();
  const act = useAction();

  async function handleConfirm() {
    if (!(await act(() => deleteGuest(guest.id)))) return false;
    toast.success(g("removed").replace("{name}", guest.name));
    router.refresh();
  }

  return (
    <ConfirmDialog
      open={Boolean(guest)}
      onClose={onClose}
      title={g("remove_title").replace("{name}", guest?.name ?? "")}
      description={g("remove_desc")}
      confirmLabel={g("remove")}
      destructive
      onConfirm={handleConfirm}
    />
  );
}
