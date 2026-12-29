"use client";

import { useDeferredValue, useState } from "react";
import { MailOpen } from "lucide-react";

import InvitationPreview from "@/components/invitation/InvitationPreview";
import { useTranslation } from "@/lib/i18n/Context";
import { SAMPLE_GUEST_QR } from "@/lib/invitation/sample-qr";

/** L'ouverture a-t-elle changé ? Ses réglages, ou son code (openingCode). */
function openingChanged(template, previous) {
  return (
    template?.opening !== previous?.opening || template?.openingCode !== previous?.openingCode
  );
}

/**
 * Aperçu des éditeurs de modèle, avec un invité et un QR code d'exemple.
 *
 * L'écran d'ouverture masquerait le contenu à chaque frappe : il n'est donc
 * affiché que sur demande, ou quand on modifie justement ses réglages.
 * Modifier autre chose le fait disparaître.
 */
export default function LivePreview({ template, event }) {
  const { t } = useTranslation();
  // L'aperçu reconstruit tout le document à chaque changement : on le laisse
  // prendre du retard sur la frappe plutôt que de ralentir le formulaire.
  const deferred = useDeferredValue(template);
  const [showOpening, setShowOpening] = useState(false);
  const [replay, setReplay] = useState(0);
  const [previous, setPrevious] = useState(template);

  if (template !== previous) {
    setPrevious(template);
    setShowOpening(openingChanged(template, previous));
  }

  return (
    <div className="relative h-full w-full">
      <InvitationPreview
        key={replay}
        template={deferred}
        event={event}
        guestName={t("common.sample_guest")}
        guestQr={SAMPLE_GUEST_QR}
        showOpening={showOpening}
      />
      <button
        type="button"
        onClick={() => {
          setShowOpening(true);
          setReplay((value) => value + 1);
        }}
        className="absolute top-3 right-3 z-10 inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-ink-600 bg-ink-900/95 px-3 text-xs font-medium text-ink-50 shadow-elevation-1 transition-colors hover:border-flame hover:text-flame"
      >
        <MailOpen className="size-4" aria-hidden="true" />
        {t(
          showOpening
            ? "portal.editor.general.replay_opening"
            : "portal.editor.general.show_opening",
        )}
      </button>
    </div>
  );
}
