"use client";

import { useMemo, useRef } from "react";

import InvitationPreview from "@/components/invitation/InvitationPreview";
import PhoneScreen from "@/components/invitation/PhoneScreen";
import { useNear } from "@/hooks/useNear";
import { usePublicTemplate } from "@/hooks/usePublicTemplate";
import { useTranslation } from "@/lib/i18n/Context";
import { sampleEvent } from "@/lib/templates/sample-event";

/**
 * Une invitation en ligne du catalogue, telle qu'un téléphone l'affiche. Elle
 * se charge à l'approche ; en attendant, sa couleur de fond tient la place.
 *
 * @param {{ id: string, name: string, background: string | null }} props.template
 */
export default function InvitationItem({ template }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const near = useNear(ref);
  const loaded = usePublicTemplate(near && template.id);
  // Calculé dans le navigateur : la date fictive est toujours à venir.
  const event = useMemo(() => (loaded ? sampleEvent() : null), [loaded]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none relative aspect-[118/178] overflow-hidden bg-ink-850 shadow-elevation-2 transition-transform duration-500 ease-(--ease-out) group-hover:-translate-y-2 group-focus-visible:-translate-y-2"
      style={{ backgroundColor: template.background ?? undefined }}
    >
      {loaded && (
        <PhoneScreen className="animate-appear">
          <InvitationPreview
            template={loaded.config}
            event={event}
            guestName={t("common.sample_guest")}
            title={template.name}
            readOnly
          />
        </PhoneScreen>
      )}
    </div>
  );
}
