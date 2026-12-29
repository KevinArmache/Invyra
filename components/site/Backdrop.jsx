import { Fragment } from "react";

import { IS_UPRIGHT, SCREENS } from "@/lib/home/framing";

const SHAPES = [
  { shape: "wide", media: `not all and ${IS_UPRIGHT}`, visibility: "upright:hidden" },
  { shape: "upright", media: IS_UPRIGHT, visibility: "wide:hidden" },
];

/**
 * Une photo de la salle, derrière un contenu. Remplit son parent.
 *
 * Deux images, une par forme d'écran : le navigateur ne télécharge pas celle
 * qui est cachée. Un `<picture>` ferait de même, mais Chrome garderait en
 * mémoire chaque page quittée, à cause de ses `<source media>`.
 *
 * Décorative : le texte de la page dit tout. Fabrication des images :
 * design/3d/README.md.
 *
 * @param {string} props.scene     nom de l'image dans public/home
 * @param {boolean} [props.first]  visible dès l'arrivée : demandée en priorité
 */
export default function Backdrop({ scene, first = false }) {
  return SHAPES.map(({ shape, media, visibility }) => {
    const src = `/home/${scene}-${shape}.webp`;
    return (
      <Fragment key={shape}>
        {first && <link rel="preload" as="image" href={src} media={media} fetchPriority="high" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- déjà à la bonne taille, 13 à 76 Ko */}
        <img
          src={src}
          {...SCREENS[shape]}
          alt=""
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 size-full object-cover ${visibility}`}
        />
      </Fragment>
    );
  });
}
