import "server-only";

import { cache } from "react";

import { getTranslations } from "@/lib/i18n/server";
import { mapTexts } from "@/lib/i18n/typography";
import { DEFAULT_PRICES, UNKNOWN_PRICES, readPrices } from "@/lib/pricing/prices";
import { fillPrices } from "@/lib/pricing/texts";
import { prisma } from "@/lib/prisma";

/** La ligne des tarifs dans la table `settings`. */
export const PRICING_KEY = "pricing";

/** La table n'existe pas encore : 019-settings.sql reste à appliquer. */
const isTableMissing = (error) => error?.code === "P2021";

/**
 * Les tarifs enregistrés, ou ceux d'origine tant qu'il n'y en a pas.
 *
 * @returns {Promise<{ prices: typeof DEFAULT_PRICES, updatedAt: Date | null, canSave: boolean }>}
 *   `canSave` : faux tant que la base n'a pas la table des réglages
 */
export async function readPricing() {
  try {
    const setting = await prisma.setting.findUnique({ where: { key: PRICING_KEY } });
    return {
      prices: setting ? readPrices(setting.value).prices : DEFAULT_PRICES,
      updatedAt: setting?.updatedAt ?? null,
      canSave: true,
    };
  } catch (error) {
    if (!isTableMissing(error)) throw error;
    return { prices: DEFAULT_PRICES, updatedAt: null, canSave: false };
  }
}

/**
 * Les tarifs à afficher. Une seule lecture par requête, partagée entre les
 * métadonnées et la page ; sans réponse de la base, tout est « sur devis ».
 */
export const getPrices = cache(async () => {
  try {
    return (await readPricing()).prices;
  } catch (error) {
    console.error("Tarifs indisponibles :", error.message);
    return UNKNOWN_PRICES;
  }
});

/**
 * Comme getTranslations(), pour une page qui cite des tarifs : `t` les écrit
 * dans les textes (voir fillPrices), et `prices` les donne aux composants.
 */
export async function getPricedTranslations() {
  const [i18n, prices] = await Promise.all([getTranslations(), getPrices()]);
  return {
    ...i18n,
    prices,
    t: (key) => mapTexts(i18n.t(key), (text) => fillPrices(text, prices, i18n.locale)),
  };
}
