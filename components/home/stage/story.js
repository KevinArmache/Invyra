import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { drawStory, stage } from "@/components/home/stage/store";
import { IS_UPRIGHT } from "@/lib/home/framing";
import { SCENES, doorAt, repliesAt } from "@/lib/home/story";

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

/** « Ouvrir l'enveloppe » : la page avance seule jusqu'à la carte posée. */
const CARD_LANDED = 0.44;

const ramp = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)));

const CUES = "[data-in], [data-out], [data-upright-in], [data-upright-out]";

/** Les deux moments où un élément entre ("In") ou sort ("Out"), s'il en a. */
function moments({ dataset }, side, upright) {
  const text = (upright && dataset[`upright${side}`]) || dataset[side.toLowerCase()];
  return text?.split(" ").map(Number);
}

/** Une scène : son déclencheur, son cadre, et les entrées de son contenu. */
function createCue(id, index, upright) {
  const section = document.getElementById(id);
  const last = index === SCENES.length - 1;
  const timeline = gsap.timeline({ paused: true, defaults: { ease: "power2.out" } });
  for (const element of section.querySelectorAll(CUES)) {
    const enter = moments(element, "In", upright);
    const leave = moments(element, "Out", upright);
    if (enter) {
      const hidden = { opacity: 0, y: Number(element.dataset.rise ?? 18), pointerEvents: "none" };
      const shown = { opacity: 1, y: 0, pointerEvents: "auto", duration: enter[1] - enter[0] };
      timeline.fromTo(element, hidden, shown, enter[0]);
    }
    if (leave) timeline.to(element, { opacity: 0, y: -14, duration: leave[1] - leave[0] }, leave[0]);
  }
  const moving = timeline.getChildren().length > 0;
  // La ligne de temps couvre toute la scène, même si rien n'y bouge à la fin.
  timeline.set({}, {}, 1);

  return {
    section,
    last,
    frame: section.querySelector("[data-frame]"),
    timeline: moving ? timeline : null,
    trigger: ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: last ? "bottom bottom" : "bottom top",
    }),
  };
}

/**
 * Un texte à la fois : le cadre d'une scène ne se montre qu'une fois presque
 * en place, et s'efface dès qu'il s'en va. Entre deux, la salle est seule.
 */
function fadeFrame({ frame, trigger: { start, end }, last }, index, scroll, height) {
  if (!frame) return;
  const top = (start - scroll) / height;
  const bottom = (end - scroll) / height;
  const entered = index === 0 ? 1 : ramp(top, 0.42, 0.08);
  const staying = last ? 1 : ramp(bottom, 0.7, 0.97);
  const opacity = String(Math.round(Math.min(entered, staying) * 100) / 100);
  if (frame.style.opacity === opacity) return;
  frame.style.opacity = opacity;
  // Ce qu'on ne voit pas ne se touche pas ; le clavier, lui, y va (showFocused).
  frame.style.pointerEvents = Number(opacity) < 0.3 ? "none" : "";
}

/**
 * Le récit : le défilement donne l'heure, tout le reste la lit.
 *
 * Un déclencheur par scène mesure son avancement ; leur somme est l'heure du
 * récit. À chaque image, l'heure montrée rejoint l'heure demandée, puis la
 * page se dessine. La scène en 3D lit le même store.
 *
 * Dans la page, `data-in="0.1 0.2"` fait apparaître un élément entre ces deux
 * moments de sa scène, et `data-out` le fait disparaître. `data-upright-in` et
 * `data-upright-out` valent pour un écran debout seulement : le texte lu, il
 * laisse la place à la salle. `data-focus-at` : au clavier, le moment à montrer
 * quand on atteint cet élément, s'il doit venir plus tard que son entrée.
 *
 * @returns {() => void}  arrête tout et rend la page à son état fixe
 */
export function startStory() {
  const upright = window.matchMedia(IS_UPRIGHT);
  let cues = [];
  let context = null;
  function build() {
    context?.revert();
    cues = [];
    context = gsap.context(() => {
      cues.push(...SCENES.map((id, index) => createCue(id, index, upright.matches)));
    });
  }
  build();

  const now = () => cues.reduce((sum, { trigger }) => sum + trigger.progress, 0);
  let before = window.scrollY;

  function draw(time, delta) {
    const step = Math.min(delta / 1000, 0.1);
    stage.time = stage.held ?? now();
    const ahead = stage.time - stage.shown;
    // Un lien vers une scène lointaine : une coupe, comme au cinéma, plutôt
    // que toute la soirée en une demi-seconde.
    if (Math.abs(ahead) > 1.2) stage.shown = stage.time - Math.sign(ahead) * 0.1;
    else stage.shown += ahead * (1 - Math.exp(-step * 8));
    if (Math.abs(stage.time - stage.shown) < 0.0002) stage.shown = stage.time;
    stage.lit = stage.shown < 2 ? 0 : repliesAt(stage.shown - 2).lit;
    stage.door = doorAt(stage.shown);
    // Un défilement rapide fait pencher les flammes.
    const scroll = window.scrollY;
    const speed = (scroll - before) / Math.max(delta, 1);
    before = scroll;
    stage.wind = Math.max(-0.5, Math.min(0.5, stage.wind * 0.92 + speed * 0.02));
    cues.forEach((cue, index) => {
      fadeFrame(cue, index, scroll, window.innerHeight);
      cue.timeline?.progress(Math.min(1, Math.max(0, stage.shown - index)));
    });
    drawStory(stage.shown);
  }

  // Arrivé au milieu de la page (retour arrière, ancre) : pas de voyage depuis
  // le début.
  stage.time = stage.shown = now();
  gsap.ticker.add(draw);

  /** Fait défiler jusqu'à un moment d'une scène. */
  function goTo({ trigger: { start, end } }, moment, duration = 0) {
    const y = start + (end - start) * moment;
    if (duration === 0) window.scrollTo({ top: y, behavior: "instant" });
    else gsap.to(window, { scrollTo: { y, autoKill: true }, duration, ease: "sine.inOut" });
  }

  function openEnvelope(event) {
    if (!event.target.closest?.('a[href$="#opening"]')) return;
    event.preventDefault();
    event.stopPropagation();
    goTo(cues[SCENES.indexOf("opening")], CARD_LANDED, 4);
  }

  /** Au clavier, la page va au moment où l'élément atteint est visible. */
  function showFocused({ target }) {
    if (!target.matches?.(":focus-visible")) return;
    const cue = cues.find(({ frame }) => frame?.contains(target));
    if (!cue) return;
    const entered = target.closest("[data-in], [data-upright-in]");
    const from =
      Number(target.closest("[data-focus-at]")?.dataset.focusAt) ||
      (entered && moments(entered, "In", upright.matches)?.[1]) ||
      0;
    // Le cadre quitte l'écran pendant la dernière hauteur d'écran de la scène.
    const { start, end } = cue.trigger;
    const until = cue.last ? 1 : Math.max(0, 1 - window.innerHeight / (end - start));
    const progress = (window.scrollY - start) / (end - start);
    if (progress < from || progress > until + 0.02) goTo(cue, Math.min(from + 0.005, until));
  }

  document.addEventListener("click", openEnvelope, { capture: true });
  document.addEventListener("focusin", showFocused);
  upright.addEventListener("change", build);

  return () => {
    upright.removeEventListener("change", build);
    document.removeEventListener("click", openEnvelope, { capture: true });
    document.removeEventListener("focusin", showFocused);
    gsap.killTweensOf(window);
    gsap.ticker.remove(draw);
    context.revert();
    for (const { frame } of cues) frame?.removeAttribute("style");
    drawStory(null);
  };
}
