"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail } from "lucide-react";
import { toast } from "sonner";

import { sendPendingInvitations } from "@/app/actions/notify";
import ConfirmButton from "@/components/common/ConfirmButton";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Envoi par e-mail à tous ceux qui n'ont rien reçu. L'action travaille par
 * lots (voir sendPendingInvitations) : le bouton montre l'avancée.
 *
 * @param {number} props.pending  invités avec un e-mail, pas encore servis
 */
export default function SendInvitations({ eventId, pending, disabled = false }) {
  const { t } = useTranslation();
  const s = (key) => t(`portal.events.details.guests.send_all.${key}`);
  const router = useRouter();
  const act = useAction();
  const [done, setDone] = useState(null);

  async function handleSend() {
    let sent = 0;
    let failed = [];
    let remaining = 1;
    let blocked = false;
    setDone(0);
    while (remaining > 0) {
      const batch = await act(() => sendPendingInvitations(eventId, failed));
      if (!batch) break;
      sent += batch.sent;
      failed = [...failed, ...batch.failed];
      remaining = batch.sent + batch.failed.length > 0 ? batch.remaining : 0;
      setDone(sent + failed.length);
      if (batch.blocked) {
        blocked = true;
        break;
      }
    }
    setDone(null);
    if (sent > 0) toast.success(s("sent").replace("{count}", String(sent)));
    if (failed.length > 0) {
      toast.error(s("failed").replace("{count}", String(failed.length)), {
        description: s("failed_hint"),
      });
    }
    if (blocked) toast.error(s("stopped"), { description: s("stopped_hint") });
    router.refresh();
  }

  if (done !== null) {
    return (
      <Button size="sm" variant="outline" disabled>
        <Loader2 className="animate-spin" aria-hidden="true" />
        <span aria-live="polite">
          {s("sending").replace("{done}", String(done)).replace("{total}", String(pending))}
        </span>
      </Button>
    );
  }

  return (
    <ConfirmButton
      title={s("title").replace("{count}", String(pending))}
      description={s("desc")}
      confirmLabel={s("confirm")}
      // La fenêtre se ferme aussitôt : l'avancée se lit sur le bouton.
      onConfirm={() => void handleSend()}
    >
      <Button size="sm" variant="outline" disabled={disabled || pending === 0}>
        <Mail aria-hidden="true" />
        {s("action")}
        <span data-numeric className="text-ink-400">
          {pending}
        </span>
      </Button>
    </ConfirmButton>
  );
}
