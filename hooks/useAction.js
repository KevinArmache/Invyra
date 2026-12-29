"use client";

import { useRef } from "react";
import { toast } from "sonner";

import { useTranslation } from "@/lib/i18n/Context";
import { refusalText } from "@/lib/refusal";

/**
 * Lance une server action et dit pourquoi elle n'a pas abouti : le refus
 * traduit, ou « L'action n'a pas abouti ». Un nouvel essai efface le message du
 * précédent.
 *
 *   const act = useAction();
 *   if (await act(() => updateGuest(id, data))) toast.success(…);
 *
 * @param {string} [failure]  ce qu'on dit d'un échec imprévu, réseau coupé
 *   compris ; « L'action n'a pas abouti » par défaut
 * @returns {<T>(work: () => Promise<T>) => Promise<T | true | null>}  le
 *   résultat, `true` si l'action ne renvoie rien, ou null après un échec
 */
export function useAction(failure) {
  const { t } = useTranslation();
  const shown = useRef(null);

  function fail(message) {
    shown.current = toast.error(message);
    return null;
  }

  return async function act(work) {
    if (shown.current !== null) toast.dismiss(shown.current);
    shown.current = null;
    try {
      const result = await work();
      return result?.error ? fail(refusalText(result, t)) : (result ?? true);
    } catch (error) {
      console.error(error);
      return fail(failure ?? t("common.error"));
    }
  };
}
