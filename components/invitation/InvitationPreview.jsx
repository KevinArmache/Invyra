"use client";

/**
 * Rend une invitation dans une iframe isolée. La construction du document
 * est dans lib/invitation/document.js.
 *
 * ── Modèle de sécurité ────────────────────────────────────────────────────
 * Un modèle est du HTML/JS arbitraire : l'iframe est donc la frontière
 * de sécurité, et elle doit réellement isoler.
 *
 * `allow-same-origin` n'est volontairement PAS dans la liste : combiné à
 * `allow-scripts`, il annule le bac à sable — le document obtient l'origine de
 * la page hôte et peut lire ses cookies et son DOM via `window.parent`. Sans
 * lui, le document a une origine opaque ; `postMessage` vers le parent
 * continue de fonctionner, donc le formulaire RSVP n'y perd rien.
 *
 * Corollaire côté parent : l'`origin` des messages vaut la chaîne "null", elle
 * ne peut donc pas servir à authentifier l'émetteur. Le parent compare
 * `event.source` à la `contentWindow` de son iframe — voir
 * InvitationExperience, qui passe cette référence via `iframeRef`.
 *
 * `allow-popups-to-escape-sandbox` : un lien `target="_blank"` de
 * l'invitation (la signature Invyra, un plan, un site de liste de mariage)
 * s'ouvre dans un onglet normal. Sans lui, l'onglet hériterait du bac à
 * sable, sans cookies ni stockage, et le site ouvert y fonctionnerait mal.
 * La page hôte n'y est pas plus exposée : l'iframe garde son origine opaque.
 */

import { useMemo, useState } from "react";

import { useTranslation } from "@/lib/i18n/Context";
import { buildInvitationDocument } from "@/lib/invitation/document";

export default function InvitationPreview({
  template,
  event,
  guestName,
  rsvpData,
  readOnly,
  guestQr,
  title,
  iframeRef,
  showOpening = true,
  onLoad,
  className = "",
}) {
  const { t } = useTranslation();
  // Sans réseau rapide, les polices d'une invitation retardent son premier
  // dessin : le cadre garde le lotus d'attente jusque-là.
  const [loaded, setLoaded] = useState(false);
  const document_ = useMemo(
    () =>
      template && event
        ? buildInvitationDocument({
            config: template,
            event,
            guestName,
            rsvpData,
            readOnly,
            showOpening,
            guestQr,
          })
        : null,
    [template, event, guestName, rsvpData, readOnly, showOpening, guestQr],
  );

  if (!document_) return null;

  return (
    <iframe
      ref={iframeRef}
      srcDoc={document_}
      title={title ?? t("common.invitation_frame").replace("{title}", event.title)}
      onLoad={(loadEvent) => {
        setLoaded(true);
        onLoad?.(loadEvent);
      }}
      className={`h-full w-full border-0 ${loaded ? "" : "preview-wait"} ${className}`}
      style={{ minHeight: "100%", display: "block" }}
      // Voir l'en-tête du fichier : `allow-same-origin` est délibérément absent.
      sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox"
    />
  );
}
