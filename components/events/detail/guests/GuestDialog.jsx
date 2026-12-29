"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { updateGuest } from "@/app/actions/guest";
import GuestFields from "@/components/events/detail/guests/GuestFields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Modification d'un invité : identité, contact et places réservées.
 *
 * @param {object | null} props.guest  null ferme la fenêtre
 */
export default function GuestDialog({ guest, onClose }) {
  const { t } = useTranslation();
  const g = (key) => t(`portal.events.details.guests.${key}`);
  const router = useRouter();
  const act = useAction();
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    const saved = await act(() => updateGuest(guest.id, data));
    setSaving(false);
    if (!saved) return;
    toast.success(g("saved"));
    onClose();
    router.refresh();
  }

  return (
    <Dialog open={Boolean(guest)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{g("edit_title")}</DialogTitle>
          <DialogDescription>{g("edit_desc")}</DialogDescription>
        </DialogHeader>
        {guest && (
          <form key={guest.id} onSubmit={handleSubmit} className="grid gap-7">
            <GuestFields defaults={guest} emailOptional={guest.source === "link"} />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
                {g("save")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
