"use client";

import { useRef } from "react";
import { flushSync } from "react-dom";
import { Plus, Trash2 } from "lucide-react";

import PricingField from "@/components/admin/pricing/PricingField";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/i18n/config";
import { useTranslation } from "@/lib/i18n/Context";
import { LOTS_MAX, formatUsd, readLot } from "@/lib/pricing/prices";

/**
 * Les cartes de visite : une ligne par quantité, avec le prix du lot et ce que
 * coûte alors une carte. Il en reste toujours une.
 *
 * @param {Array<{ id: string, quantity: string, price: string, isNew?: boolean }>} props.lots
 *   tels qu'ils sont saisis ; `isNew` : ajouté depuis le dernier envoi, sa ligne
 *   n'est pas encore à corriger
 * @param {(field: string) => string | undefined} props.refusalOf
 */
export default function CardLots({ lots, onChange, refusalOf }) {
  const { t, locale } = useTranslation();
  const k = (key) => t(`portal.admin.pricing.${key}`);
  const added = useRef(0);
  const addButton = useRef(null);
  const isFull = lots.length >= LOTS_MAX;

  function change(id, changes) {
    onChange(lots.map((lot) => (lot.id === id ? { ...lot, ...changes } : lot)));
  }

  function add() {
    added.current += 1;
    onChange([...lots, { id: `new-${added.current}`, quantity: "", price: "", isNew: true }]);
  }

  function remove(id) {
    // Le bouton retiré avait le focus : il passe à « Ajouter une quantité ».
    flushSync(() => onChange(lots.filter((lot) => lot.id !== id)));
    addButton.current?.focus();
  }

  /** Le prix d'une seule carte, dès que la ligne se lit. */
  function unitPrice({ quantity, price }) {
    if (price === null) return k("on_request");
    if (!quantity || !price) return undefined;
    return k("lot_unit").replace("{price}", formatUsd(price / quantity, locale, 3));
  }

  return (
    <div>
      <table className="w-full max-w-xl">
        <thead>
          <tr className="text-left text-sm leading-tight text-ink-100">
            <th scope="col" className="w-2/5 pr-4 pb-2 font-medium">
              {k("lot_quantity")}
            </th>
            <th scope="col" className="pb-2 font-medium">
              {k("lot_price")}
            </th>
            <td className="w-12" />
          </tr>
        </thead>
        <tbody>
          {lots.map((lot, index) => {
            const known = readLot(lot);
            const count = known.quantity && formatCount(known.quantity, locale);
            const refusal = (field) =>
              lot.isNew ? undefined : refusalOf(`cards.${index}.${field}`);
            return (
              <tr key={lot.id} className="align-top">
                <td className="pr-4 pb-4">
                  <PricingField
                    name={`cards.${index}.quantity`}
                    aria-label={k("lot_quantity")}
                    value={lot.quantity}
                    onChange={(quantity) => change(lot.id, { quantity })}
                    refusal={refusal("quantity")}
                    autoFocus={lot.isNew}
                  />
                </td>
                <td className="pb-4">
                  <PricingField
                    name={`cards.${index}.price`}
                    aria-label={count ? k("lot_price_for").replace("{n}", count) : k("lot_price")}
                    value={lot.price}
                    onChange={(price) => change(lot.id, { price })}
                    hint={unitPrice(known)}
                    refusal={refusal("price")}
                    isAmount
                  />
                </td>
                <td className="pb-4 text-right">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="hover:text-destructive"
                    onClick={() => remove(lot.id)}
                    disabled={lots.length === 1}
                    aria-label={k("lot_remove").replace("{n}", count ?? String(index + 1))}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-1 flex flex-wrap items-center gap-4">
        <Button
          ref={addButton}
          type="button"
          variant="outline"
          size="sm"
          onClick={add}
          disabled={isFull}
        >
          <Plus aria-hidden="true" />
          {k("lot_add")}
        </Button>
        {isFull && (
          <p className="text-sm text-ink-400">{k("lot_max").replace("{n}", String(LOTS_MAX))}</p>
        )}
      </div>
    </div>
  );
}
