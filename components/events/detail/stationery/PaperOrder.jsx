"use client";

import { FileDown, Loader2, MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCount } from "@/lib/i18n/config";
import { PRINT_MIN_QUANTITY, PRINT_PRICE_USD, formatUsd, whatsappLink } from "@/lib/site";
import { useTranslation } from "@/lib/i18n/Context";

/** Une même carte pour tous, ou une carte au nom de chacun. */
function ModeOption({ checked, disabled, label, hint, onChange }) {
  return (
    <label
      className={`grid cursor-pointer grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 border-l-2 py-1 pl-4 transition-colors ${
        checked ? "border-flame" : "border-ink-700 hover:border-ink-500"
      } ${disabled ? "pointer-events-none opacity-45" : ""}`}
    >
      <input
        type="radio"
        name="stationery-mode"
        className="mt-1 size-4 accent-flame"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <span>
        <span className="block font-medium text-ink-50">{label}</span>
        <span className="mt-1 block text-sm leading-relaxed text-ink-400">{hint}</span>
      </span>
    </label>
  );
}

/**
 * La commande : une même carte pour tous ou une carte par invité, le nombre,
 * le montant, puis WhatsApp. Le prix est à l'invitation, commande minimum
 * comprise ; en mode nominatif, les cartes ajoutées pour l'atteindre sont
 * imprimées sans nom.
 *
 * @param {boolean} props.named     carte au nom de chaque invité
 * @param {string}  props.copies    nombre saisi (texte, borné au calcul)
 */
export default function PaperOrder({
  eventTitle,
  templateName,
  formatName,
  guestCount,
  hasLink,
  named,
  onNamed,
  copies,
  onCopies,
  onProof,
  downloading,
}) {
  const { t, locale } = useTranslation();
  const k = (key) => t(`portal.events.details.stationery.${key}`);
  const s = (key) => t(`stationery.${key}`);

  const quantity = Math.max(
    named ? guestCount : Math.round(Number(copies)) || 0,
    PRINT_MIN_QUANTITY,
  );
  const price = formatUsd(PRINT_PRICE_USD, locale);
  const total = formatUsd(quantity * PRINT_PRICE_USD, locale);

  const orderHref = whatsappLink(
    k("order_message")
      .replace("{event}", eventTitle)
      .replace("{name}", templateName)
      .replace("{format}", formatName)
      .replace("{mode}", k(named ? "order_mode_named" : "order_mode_generic"))
      .replace("{quantity}", formatCount(quantity, locale))
      .replace("{price}", price)
      .replace("{total}", total),
  );

  return (
    <div className="grid gap-7 p-5 sm:p-6">
      <fieldset className="grid gap-5">
        <legend className="mb-4 text-sm text-ink-400">{k("mode_label")}</legend>
        <ModeOption
          checked={!named}
          onChange={() => onNamed(false)}
          label={k("generic_option")}
          hint={hasLink ? k("generic_hint") : `${k("generic_hint_no_link")} ${k("enable_link_tip")}`}
        />
        <ModeOption
          checked={named}
          onChange={() => onNamed(true)}
          disabled={guestCount === 0}
          label={k("named_option").replace("{count}", String(guestCount))}
          hint={k("named_hint")}
        />
      </fieldset>

      {!named && (
        <div className="grid gap-2">
          <Label htmlFor="stationery-copies">{k("quantity_label")}</Label>
          <Input
            id="stationery-copies"
            type="number"
            inputMode="numeric"
            min={PRINT_MIN_QUANTITY}
            value={copies}
            onChange={(event) => onCopies(event.target.value)}
            onBlur={() => onCopies(String(quantity))}
            aria-describedby="stationery-copies-hint"
            className="w-36"
            data-numeric
          />
          <p id="stationery-copies-hint" className="text-xs text-ink-400">
            {k("min_hint").replace("{min}", String(PRINT_MIN_QUANTITY))}
          </p>
        </div>
      )}

      <div className="border-y border-ink-700 py-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2">
          <p data-numeric className="text-sm text-ink-300">
            {k("quantity_line").replace("{quantity}", formatCount(quantity, locale)).replace("{price}", price)}
          </p>
          <p className="numeral text-5xl text-ink-50">
            <span className="sr-only">{k("total_label")} </span>
            {total}
          </p>
        </div>
        {named && guestCount < PRINT_MIN_QUANTITY && (
          <p className="mt-3 text-sm text-ink-400">
            {k("min_note").replace("{min}", String(PRINT_MIN_QUANTITY))}
          </p>
        )}
      </div>

      <div className="grid gap-2.5">
        <Button asChild size="lg">
          <a href={orderHref} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden="true" />
            {s("order_cta")}
          </a>
        </Button>
        <Button variant="outline" onClick={onProof} disabled={downloading !== null}>
          {downloading === "proof" ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <FileDown aria-hidden="true" />
          )}
          {s("proof_cta")}
        </Button>
        <p className="mt-1 text-sm leading-relaxed text-ink-400">
          {s("order_note").replace("{min}", String(PRINT_MIN_QUANTITY))}
        </p>
      </div>
    </div>
  );
}
