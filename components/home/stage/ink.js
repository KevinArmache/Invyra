import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

import { LOTUS_PATHS } from "@/lib/brand/lotus";

/** Famille de police chargée par next/font, telle que le navigateur la connaît. */
function family(variable, fallback) {
  const value = getComputedStyle(document.body).getPropertyValue(variable).trim();
  return value ? `${value}, ${fallback}` : fallback;
}

export function scriptFont() {
  return family("--font-pinyon", "cursive");
}

/** Attend l'écriture manuscrite avant de tracer un prénom. */
export function loadScript() {
  return document.fonts.load(`120px ${scriptFont()}`).catch(() => null);
}

function canvasTexture(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return { canvas, context: canvas.getContext("2d"), texture };
}

/** Taille qui fait tenir un prénom dans une largeur. */
function fit(context, text, font, size, width) {
  context.font = `${size}px ${font}`;
  const measured = context.measureText(text).width;
  if (measured > width) context.font = `${Math.floor((size * width) / measured)}px ${font}`;
}

export function drawLotus(context, x, y, width, color) {
  context.save();
  context.translate(x - width / 2, y - (width * 0.78) / 2);
  context.scale(width / 100, width / 100);
  context.fillStyle = color;
  for (const path of LOTUS_PATHS) context.fill(new Path2D(path));
  context.restore();
}

/** Un prénom à la plume, sur fond transparent. */
export function nameTexture() {
  const { canvas, context, texture } = canvasTexture(1024, 288);
  return {
    texture,
    draw(name) {
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.textAlign = "center";
      context.textBaseline = "alphabetic";
      context.fillStyle = "#000";
      fit(context, name, scriptFont(), 200, 960);
      context.fillText(name, canvas.width / 2, 198);
      texture.needsUpdate = true;
    },
  };
}

/** Filet gravé aux coins rentrants, comme sur les objets en papier du site. */
function engraved(context, inset, scoop, width, height) {
  context.beginPath();
  context.arc(inset, inset, scoop, Math.PI / 2, 0, true);
  context.arc(width - inset, inset, scoop, Math.PI, Math.PI / 2, true);
  context.arc(width - inset, height - inset, scoop, -Math.PI / 2, Math.PI, true);
  context.arc(inset, height - inset, scoop, 0, -Math.PI / 2, true);
  context.closePath();
  context.stroke();
}

/**
 * Un carton au prénom de l'invité : filets, lotus, écriture. Debout pour
 * l'invitation glissée dans l'enveloppe, couché pour le marque-place.
 */
export function cardTexture({ width, height, lotus, script }) {
  const { context, texture } = canvasTexture(width, height);
  return {
    texture,
    draw(name) {
      const unit = Math.min(width, height) / 100;
      context.fillStyle = "#f3ecdb";
      context.fillRect(0, 0, width, height);
      context.strokeStyle = "#a87f38";
      context.lineWidth = unit * 0.7;
      engraved(context, unit * 5, unit * 7, width, height);
      context.lineWidth = unit * 0.3;
      engraved(context, unit * 7.4, unit * 7, width, height);
      drawLotus(context, width / 2, height * lotus.y, unit * lotus.size, "#a87f38");
      context.fillStyle = "#22322c";
      context.textAlign = "center";
      fit(context, name, scriptFont(), unit * script.size, width - unit * 32);
      context.fillText(name, width / 2, height * script.y);
      texture.needsUpdate = true;
    },
  };
}

/** Les deux cartons au prénom du visiteur, tracés ensemble. */
export function guestCards() {
  const invitation = cardTexture({ width: 680, height: 1024, lotus: { y: 0.36, size: 36 }, script: { y: 0.62, size: 27 } });
  const place = cardTexture({ width: 768, height: 512, lotus: { y: 0.3, size: 24 }, script: { y: 0.74, size: 34 } });
  return {
    invitation: invitation.texture,
    place: place.texture,
    draw(name) {
      invitation.draw(name);
      place.draw(name);
    },
  };
}

/** Doublure de l'enveloppe : un semis de lotus vieil or sur vert nuit. */
export function liningTexture() {
  const { canvas, context, texture } = canvasTexture(256, 256);
  context.fillStyle = "#24463b";
  context.fillRect(0, 0, canvas.width, canvas.height);
  drawLotus(context, 64, 64, 66, "#a9824a");
  drawLotus(context, 192, 192, 66, "#a9824a");
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}
