"use client";

import { useEffect, useRef } from "react";
import { Check } from "lucide-react";

import Scene, { SceneText } from "@/components/home/Scene";
import { useGuestName } from "@/components/home/guest";
import { progressOf, span, watchStory } from "@/components/home/stage/store";
import Lotus from "@/components/common/Lotus";
import { PRESENT, arrivedAt } from "@/lib/home/story";
import { SAMPLE_GUEST_QR } from "@/lib/invitation/sample-qr";
import { useTranslation } from "@/lib/i18n/Context";

/** Moment où le billet est reconnu. */
const SCANNED = 0.26;

/** Quatrième scène : le billet est lu, la porte s'ouvre, le compteur avance. */
export default function Arrival() {
  const { t } = useTranslation();
  const c = (key) => t(`home.arrival.${key}`);
  const guest = useGuestName();
  const ticket = useRef(null);

  useEffect(
    () =>
      watchStory((shown) => {
        const root = ticket.current;
        if (!root || (shown !== null && (shown < 2.4 || shown > 4.4))) return;
        const progress = shown === null ? 1 : progressOf(3, shown);
        root.toggleAttribute("data-scanned", progress >= SCANNED);
        const beam = span(progress, 0.1, SCANNED - 0.01);
        root.style.setProperty("--beam", beam);
        root.style.setProperty("--beam-light", beam > 0 && beam < 1 ? 1 : 0);
        const figure = root.querySelector("[data-arrived]");
        const count = shown === null ? PRESENT : arrivedAt(progress);
        if (figure.textContent === String(count)) return;
        figure.textContent = count;
        const { one, many } = figure.nextElementSibling.dataset;
        figure.nextElementSibling.textContent = count > 1 ? many : one;
      }),
    [],
  );

  return (
    <Scene id="arrival" className="justify-between gap-8 upright:min-h-[150svh] upright:story:min-h-0 wide:justify-center">
      <SceneText id="arrival" title={c("title")} leaves="0.22 0.3" className="wide:max-w-[min(33rem,42%)]">
        {c("text")}
      </SceneText>

      <div
        ref={ticket}
        data-scanned=""
        className="group w-full max-w-[27rem] upright:mx-auto wide:mt-4 wide:w-[min(27rem,40%)]"
      >
        <div className="paper plate-lg filet grid grid-cols-[1fr_auto] items-center gap-4 p-5 shadow-elevation-3 sm:p-6">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[0.8125rem] font-medium text-ink-300">
              <Lotus className="h-3.5 text-metal" />
              {c("ticket")}
            </p>
            {/* Un prénom long s'écrit plus petit, comme à la plume. */}
            <p
              className="script mt-3 py-1 leading-tight whitespace-nowrap text-ink-50"
              style={{ fontSize: `min(2.6rem, ${27 / guest.length}rem)` }}
            >
              {guest}
            </p>
            <p className="mt-1 text-sm text-ink-300">{t("home.one_seat")}</p>
            <p className="mt-3 font-mono text-xs tracking-wide text-ink-400">{SAMPLE_GUEST_QR.code}</p>
          </div>
          <div className="relative size-28 overflow-hidden sm:size-32">
            <div
              aria-hidden="true"
              className="size-full [&>svg]:size-full"
              dangerouslySetInnerHTML={{ __html: SAMPLE_GUEST_QR.svg }}
            />
            {/* Le trait du lecteur, qui descend sur le code. */}
            <span
              aria-hidden="true"
              className="absolute inset-x-0 h-8 -translate-y-full border-b-2 border-[#1f6b42] bg-linear-to-b from-transparent to-[#1f6b42]/35"
              style={{ top: "calc(var(--beam, 0) * 120%)", opacity: "var(--beam-light, 0)" }}
            />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-4 text-sm">
          <p className="flex items-center gap-2 font-medium text-positive transition-opacity duration-200 not-group-data-scanned:opacity-0">
            <Check className="size-4.5" aria-hidden="true" />
            {c("valid")}
          </p>
          <p className="text-ink-100">
            <span data-arrived className="numeral mr-1.5 align-baseline text-3xl text-ink-50">
              {PRESENT}
            </span>
            <span
              data-one={c("arrived_one").replace("{n}", PRESENT)}
              data-many={c("arrived").replace("{n}", PRESENT)}
            >
              {c("arrived").replace("{n}", PRESENT)}
            </span>
          </p>
        </div>
      </div>
    </Scene>
  );
}
