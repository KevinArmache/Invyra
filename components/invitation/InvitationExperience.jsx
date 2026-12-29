"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { updateRsvpStatus } from "@/app/actions/invitation";
import WaitingLotus from "@/components/common/WaitingLotus";
import GuestDock from "@/components/invitation/GuestDock";
import InvitationPreview from "@/components/invitation/InvitationPreview";
import RsvpDetailsSheet from "@/components/invitation/RsvpDetailsSheet";
import WelcomeNote from "@/components/invitation/WelcomeNote";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Délai avant le panneau de réponse : le modèle joue d'abord sa propre
 * confirmation (confettis, cachet, avion en papier).
 */
const SHEET_DELAY = 1400;

/**
 * L'invitation telle que la voit l'invité, en plein écran.
 *
 * L'écran d'ouverture (enveloppe, cachet, rideau) fait partie du document de
 * l'invitation (lib/invitation/opening.js) : la page ne fait qu'afficher ce
 * document, sur un fond de la couleur du modèle, et le révèle en fondu une
 * fois chargé. Aucun écran intermédiaire, aucun flash.
 *
 * Le relais RSVP écoute les `postMessage` de l'iframe. Comme celle-ci est en
 * bac à sable sans `allow-same-origin`, son origine vaut la chaîne "null" et
 * ne peut donc pas authentifier l'émetteur : on compare `event.source` à la
 * `contentWindow` de notre propre iframe. Sans ce contrôle, n'importe quel
 * script de la page pourrait envoyer une réponse à la place de l'invité.
 *
 * Après une réponse, le carton-réponse (RsvpDetailsSheet) monte par-dessus le
 * modèle. Une fois l'enveloppe ouverte (`INVITATION_OPENED`), GuestDock mène au
 * billet, à l'itinéraire et aux souvenirs.
 *
 * @param {object} props.space       pages ouvertes à l'invité (lib/invitation/guest-space.js)
 * @param {string} props.background  couleur de fond du modèle
 * @param {string} props.accent      couleur d'accent du modèle, pour l'attente
 * @param {{ code: string, svg: string }} [props.ticket]  QR code d'entrée de
 *   l'invité, affiché sur l'invitation (lib/invitation/guest-qr.js)
 * @param {boolean} [props.welcome]  l'invité vient de s'inscrire par le lien
 *   unique : un encart l'invite à garder cette adresse (WelcomeNote)
 */
export default function InvitationExperience({
  token,
  event,
  guest,
  ticket,
  space,
  background,
  accent,
  welcome = false,
}) {
  const { t } = useTranslation();
  const [isLoaded, setIsLoaded] = useState(false);
  const [isOpened, setIsOpened] = useState(false);
  // Figé au premier rendu : l'invitation affiche elle-même la réponse de
  // l'invité. Si ces données changeaient, le document serait reconstruit et
  // l'invitation rechargée (retour en haut, animations rejouées).
  const [initialRsvp] = useState(guest);
  // Réponse à jour, pour le carton-réponse et les pages de l'invité.
  const [rsvp, setRsvp] = useState(guest);
  // `key` remonte le carton à chaque réponse, avec ses champs à jour.
  const [sheet, setSheet] = useState(null);
  const iframeRef = useRef(null);
  const sheetTimer = useRef(null);

  const submitRsvp = useCallback(
    async (payload) => {
      if (!payload?.rsvp_status) return;
      try {
        const result = await updateRsvpStatus(token, payload);
        setRsvp(result.guest);
        clearTimeout(sheetTimer.current);
        sheetTimer.current = setTimeout(() => {
          setSheet({ status: result.guest.rsvp_status, key: Date.now(), open: true });
        }, SHEET_DELAY);
      } catch (caught) {
        console.error("RSVP failed:", caught);
        toast.error(t("invite.rsvp_error"));
      }
    },
    [token, t],
  );

  useEffect(() => () => clearTimeout(sheetTimer.current), []);

  useEffect(() => {
    function handleMessage(messageEvent) {
      if (messageEvent.source !== iframeRef.current?.contentWindow) return;
      const type = messageEvent.data?.type;
      // Document analysé et polices prêtes (voir READY_SCRIPT dans
      // lib/invitation/document.js) : on n'attend pas les photos.
      if (type === "INVITATION_READY") {
        setIsLoaded(true);
        return;
      }
      if (type === "INVITATION_OPENED") {
        setIsOpened(true);
        return;
      }
      if (type !== "RSVP_SUBMIT") return;
      submitRsvp(messageEvent.data.data);
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [submitRsvp]);

  // Filet de sécurité : un modèle code dont le script casserait le signal ne
  // doit pas laisser l'invité devant un écran noir.
  useEffect(() => {
    const timer = setTimeout(() => setIsLoaded(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  // Couleur de la barre du navigateur mobile, posée ici plutôt que par
  // generateViewport, qui retarderait toute la page (voir la page invite).
  useEffect(() => {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = background;
  }, [background]);

  return (
    <main className="fixed inset-0" style={{ background }}>
      <h1 className="sr-only">{event.title}</h1>
      <InvitationPreview
        iframeRef={iframeRef}
        template={event.invitationTemplate}
        event={event}
        guestName={guest.name}
        rsvpData={initialRsvp}
        guestQr={ticket}
        title={t("common.invitation_frame").replace("{title}", event.title)}
        onLoad={() => setIsLoaded(true)}
        // Invisible, l'invitation ne reçoit pas les touchers : sinon un
        // invité impatient ouvrirait l'enveloppe sans la voir.
        className={`transition-opacity duration-700 ease-out ${
          isLoaded ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Pendant le chargement du modèle (polices, photos) : le fond et le
          lotus ont déjà ses couleurs. */}
      <div
        aria-hidden={isLoaded}
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          isLoaded ? "opacity-0" : "opacity-100"
        }`}
      >
        <WaitingLotus label={t("invite.loading")} className="size-full" style={{ color: accent }} />
      </div>

      {welcome && isOpened && <WelcomeNote eventTitle={event.title} />}

      {isOpened && !sheet?.open && (
        <GuestDock
          token={token}
          space={{ ...space, ticket: rsvp.rsvp_status === "confirmed" }}
        />
      )}

      {sheet && (
        <RsvpDetailsSheet
          key={sheet.key}
          open={sheet.open}
          onOpenChange={(open) => setSheet((current) => ({ ...current, open }))}
          status={sheet.status}
          token={token}
          guest={rsvp}
          onSaved={setRsvp}
        />
      )}
    </main>
  );
}
