"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import GuestCard from "@/components/home/GuestCard";
import Scene, { SceneText } from "@/components/home/Scene";
import { useGuestName } from "@/components/home/guest";
import { stage, watchStory } from "@/components/home/stage/store";
import Choices from "@/components/common/Choices";
import InvitationPreview from "@/components/invitation/InvitationPreview";
import PhoneScreen from "@/components/invitation/PhoneScreen";
import { useInvitationReady } from "@/hooks/useInvitationReady";
import { useNear } from "@/hooks/useNear";
import { usePublicTemplate } from "@/hooks/usePublicTemplate";
import { SAMPLE_GUEST_QR } from "@/lib/invitation/sample-qr";
import { sampleEvent } from "@/lib/templates/sample-event";
import { useTranslation } from "@/lib/i18n/Context";

/** Le prénom, une fois que le visiteur a fini de l'écrire. */
function useSettled(value) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), 600);
    return () => clearTimeout(timer);
  }, [value]);
  return settled;
}

/**
 * Deuxième scène : la carte sort de l'enveloppe et devient une vraie
 * invitation de la galerie, au prénom du visiteur, que l'on peut toucher.
 *
 * @param {Array<{ id: string, name: string, category: string }>} props.occasions
 */
export default function Opening({ occasions }) {
  const { t } = useTranslation();
  const c = (key) => t(`home.opening.${key}`);
  const frame = useRef(null);
  const [occasion, setOccasion] = useState(occasions[0]?.category);
  const near = useNear(frame, "120% 0px");

  const guest = useSettled(useGuestName());
  const choice = occasions.find(({ category }) => category === occasion);
  const template = usePublicTemplate(near && choice?.id);
  const [ready, invitationProps] = useInvitationReady(template?.id);
  // Sans musique : elle démarrerait au toucher, sur une page que le visiteur
  // n'a pas ouverte pour en écouter. La date fictive est toujours à venir.
  const invitation = useMemo(
    () => template && { config: { ...template.config, music: null }, event: sampleEvent() },
    [template],
  );

  // En récit, la carte en 3D vise ce cadre. Tant qu'il est invisible, le clavier
  // passe l'invitation : le récit ne sait rien de ce qui se passe dans un iframe.
  useEffect(
    () =>
      watchStory((shown) => {
        const box = frame.current;
        if (!box) return;
        const unseen = shown !== null && (shown < 1.4 || shown > 1.76);
        if (box.inert !== unseen) box.inert = unseen;
        if (shown === null || shown < 0.9 || shown > 1.6) return;
        const { x, y, width, height } = box.getBoundingClientRect();
        stage.frame = { x, y, width, height };
      }),
    [],
  );

  return (
    <Scene
      id="opening"
      className="gap-8 upright:story:gap-4 upright:story:pt-20 upright:story:pb-7 wide:grid wide:grid-cols-[minmax(0,1fr)_auto] wide:items-center wide:gap-12 lg:pr-[9vw]"
    >
      <div className="min-w-0 wide:max-w-[min(33rem,36vw)]">
        {/* Debout, le texte s'efface avant que l'invitation prenne l'écran. */}
        <div
          data-upright-out="0.2 0.27"
          className="upright:story:pointer-events-none upright:story:absolute upright:story:inset-x-5 upright:story:top-24 sm:upright:story:inset-x-8"
        >
          <SceneText id="opening" title={c("title")}>
            {c("text").replace("{name}", guest)}
          </SceneText>
        </div>
        {occasions.length > 0 && (
          <div
            data-upright-in="0.3 0.36"
            data-focus-at="0.46"
            className="mt-6 upright:story:mt-0 wide:mt-9"
          >
            <p className="mb-3 text-sm font-medium text-ink-100 upright:sr-only">{c("occasion")}</p>
            <Choices
              label={c("occasion")}
              scroll
              value={occasion}
              onChange={setOccasion}
              options={occasions.map(({ category }) => ({
                value: category,
                label: t(`common.categories.${category}`),
              }))}
            />
            <Link
              href="/templates"
              className="link mt-6 inline-flex items-center gap-2 text-[0.9375rem] font-medium upright:hidden"
            >
              {c("all")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      <figure className="mx-auto flex min-h-0 w-full flex-col items-center justify-center upright:flex-1 wide:w-auto">
        <div
          ref={frame}
          data-in="0.38 0.43"
          data-rise="0"
          className="relative aspect-[118/178] overflow-hidden shadow-elevation-3 upright:h-[min(31rem,52svh)] upright:story:h-auto upright:story:max-h-[min(46rem,calc((100vw-2.5rem)*178/118))] upright:story:min-h-0 upright:story:flex-1 wide:h-[min(41rem,70svh)]"
        >
          {/* Un peu en retrait une fois couvert : l'arrondi du cadre le laisserait
              dépasser d'un filet. */}
          <GuestCard name={guest} className={ready ? "inset-px" : "inset-0"} />
          {/* La carte attend que l'invitation soit dessinée, puis le devient. */}
          {invitation && (
            <PhoneScreen
              className={`transition-opacity duration-300 ${ready ? "" : "pointer-events-none opacity-0"}`}
            >
              <InvitationPreview
                key={template.id}
                {...invitationProps}
                template={invitation.config}
                event={invitation.event}
                guestName={guest}
                guestQr={SAMPLE_GUEST_QR}
                title={c("frame").replace("{model}", template.name)}
              />
            </PhoneScreen>
          )}
        </div>
        <figcaption data-in="0.4 0.46" className="mt-4 text-center text-sm text-ink-100 upright:story:mt-3">
          {ready ? c("hint") : " "}
        </figcaption>
      </figure>

      <Link
        href="/templates"
        data-upright-in="0.4 0.46"
        className="link mx-auto inline-flex items-center gap-2 text-[0.9375rem] font-medium wide:hidden"
      >
        {c("all")}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </Scene>
  );
}
