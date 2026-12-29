"use client";

import { useEffect, useRef } from "react";

import Scene, { SceneText } from "@/components/home/Scene";
import { useGuestName } from "@/components/home/guest";
import { watchStory } from "@/components/home/stage/store";
import { RsvpMark } from "@/components/common/Rsvp";
import { ABSENT, INVITED, MAYBE, PRESENT, REPLIES, repliesAt } from "@/lib/home/story";
import { useTranslation } from "@/lib/i18n/Context";

const TOTALS = { confirmed: PRESENT, maybe: MAYBE, declined: ABSENT };

/** Sur un écran bas, moins de lignes : les bougies restent en vue. */
const MORE = "upright:hidden [@container_scene_(max-height:740px)]:hidden";
const ROOM = [
  "",
  "",
  "upright:[@container_scene_(max-height:580px)]:hidden",
  "upright:[@container_scene_(max-height:660px)]:hidden",
  MORE,
  MORE,
  MORE,
];

/**
 * Troisième scène : chaque réponse allume une bougie. Le suivi se lit comme
 * dans l'espace du client. Les chiffres et les lignes sont écrits à l'image,
 * sans rendu React : ils avancent avec les bougies.
 */
export default function Replies() {
  const { t } = useTranslation();
  const c = (key) => t(`home.replies.${key}`);
  const guest = useGuestName();
  const panel = useRef(null);

  useEffect(
    () =>
      watchStory((shown) => {
        const root = panel.current;
        if (!root || (shown !== null && shown < 1.4)) return;
        const at = shown === null ? { rows: REPLIES.length, others: true, ...TOTALS } : repliesAt(shown - 2);
        for (const figure of root.querySelectorAll("[data-count]")) {
          const count = Math.round(at[figure.dataset.count]);
          if (figure.textContent === String(count)) continue;
          figure.textContent = count;
          const { one, many } = figure.nextElementSibling.dataset;
          figure.nextElementSibling.textContent = count > 1 ? many : one;
        }
        root.querySelectorAll("[data-row]").forEach((row, index) => {
          row.toggleAttribute("data-off", index >= at.rows);
        });
        root.querySelector("[data-others]").toggleAttribute("data-off", !at.others);
      }),
    [],
  );

  const seats = (count) => (count === 1 ? t("home.one_seat") : t("home.seats").replace("{n}", count));

  return (
    <Scene id="replies" className="justify-between gap-6 upright:min-h-[150svh] upright:story:min-h-0 wide:justify-center">
      <SceneText id="replies" title={c("title")} leaves="0.2 0.28" className="wide:max-w-[min(33rem,42%)]">
        {c("text")}
      </SceneText>

      <div
        ref={panel}
        className="surface w-full max-w-[27rem] bg-ink-850/92 p-5 sm:p-6 upright:mx-auto wide:mt-4 wide:w-[min(27rem,40%)]"
      >
        <div className="flex items-end justify-between gap-4">
          <p className="flex items-baseline gap-2.5">
            <span data-count="confirmed" className="numeral text-6xl text-flame sm:text-7xl">
              {PRESENT}
            </span>
            <span data-one={c("present_one")} data-many={c("present")} className="text-sm text-ink-100">
              {c("present")}
            </span>
          </p>
          <p className="pb-1 text-right text-sm leading-relaxed text-ink-300">
            <span data-numeric data-count="maybe">{MAYBE}</span>{" "}
            <span data-one={c("maybe")} data-many={c("maybe")}>{c("maybe")}</span>
            <br />
            <span data-numeric data-count="declined">{ABSENT}</span>{" "}
            <span data-one={c("declined_one")} data-many={c("declined")}>{c("declined")}</span>
          </p>
        </div>

        <ul className="mt-4 divide-y divide-ink-700 border-t border-ink-700">
          {REPLIES.map(({ name, seats: count, answer, channel }, index) => (
            <li
              key={name ?? "guest"}
              data-row
              className={`flex items-center gap-3 py-2.5 transition-[opacity,translate] duration-300 data-off:translate-y-1.5 data-off:opacity-0 ${ROOM[index]}`}
            >
              <RsvpMark answer={answer} className="mx-1" />
              <span className="min-w-0 flex-1 truncate text-sm text-ink-50">{name ?? guest}</span>
              <span className="text-[0.8125rem] whitespace-nowrap text-ink-300">
                {answer === "confirmed" ? seats(count) : t(`common.answer.${answer}`)}
              </span>
              <span className="w-16 text-right text-[0.8125rem] text-ink-400">{c(channel)}</span>
            </li>
          ))}
        </ul>
        <p
          data-others
          className="mt-3 text-[0.8125rem] text-ink-400 transition-opacity duration-300 data-off:opacity-0"
        >
          {c("invited").replace("{n}", INVITED)}
        </p>
      </div>
    </Scene>
  );
}
