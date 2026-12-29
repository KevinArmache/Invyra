"use server";

import { PRICING_KEY } from "@/lib/pricing/data";
import { readPrices } from "@/lib/pricing/prices";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "./auth";

/**
 * Enregistre les tarifs. Chaque page les relit quand on l'ouvre : ils
 * s'affichent aussitôt, sans déploiement.
 *
 * @param {object} input  tels qu'ils sont saisis (voir readPrices)
 * @returns {Promise<{ error: string } | { success: true }>}
 */
export async function savePrices(input) {
  await requirePermission("pricing.manage");
  const { prices, refusals } = readPrices(input);
  const [error] = Object.values(refusals);
  if (error) return { error };

  await prisma.setting.upsert({
    where: { key: PRICING_KEY },
    create: { key: PRICING_KEY, value: prices },
    update: { value: prices },
  });
  return { success: true };
}
