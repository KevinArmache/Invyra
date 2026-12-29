"use client";

import { useRef } from "react";

import InvitationPreview from "@/components/invitation/InvitationPreview";
import PhoneScreen from "@/components/invitation/PhoneScreen";
import { useNear } from "@/hooks/useNear";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Vignette d'un modèle : l'invitation en lecture seule, telle qu'un téléphone
 * l'affiche, réduite à la taille de son parent.
 *
 * L'iframe n'est créée qu'à l'approche de la carte à l'écran : une liste de
 * modèles ne charge ainsi que les invitations qu'on regarde (polices, photo
 * d'accueil), au lieu de toutes d'un coup.
 */
export default function TemplateThumbnail({ template, event, guestName, title }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const near = useNear(ref);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0">
      {near && (
        <PhoneScreen>
          <InvitationPreview
            template={template}
            event={event}
            guestName={guestName ?? t("common.sample_guest")}
            title={title}
            readOnly
          />
        </PhoneScreen>
      )}
    </div>
  );
}
