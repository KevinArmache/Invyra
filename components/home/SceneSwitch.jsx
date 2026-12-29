"use client";

import Choices from "@/components/common/Choices";
import { chooseSceneLevel, useSceneLevel } from "@/components/home/useSceneLevel";
import { useTranslation } from "@/lib/i18n/Context";

/** Le visiteur choisit ce que la page lui montre : la salle en 3D, ou ses photos. */
export default function SceneSwitch({ className }) {
  const { t } = useTranslation();
  const level = useSceneLevel();

  function choose(next) {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    chooseSceneLevel(next === "light" && calm ? "calm" : next);
    // La hauteur de la page change ; ce réglage est tout en bas : on y reste.
    requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight));
  }

  return (
    <Choices
      className={className}
      label={t("home.level.label")}
      value={level === "calm" ? "light" : level}
      onChange={choose}
      options={["full", "light"].map((key) => ({ value: key, label: t(`home.level.${key}`) }))}
    />
  );
}
