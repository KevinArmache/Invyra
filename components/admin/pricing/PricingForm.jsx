"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { savePrices } from "@/app/actions/pricing";
import CardLots from "@/components/admin/pricing/CardLots";
import PricingField from "@/components/admin/pricing/PricingField";
import ActionBar from "@/components/common/ActionBar";
import FormSection from "@/components/common/FormSection";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { formatCount } from "@/lib/i18n/config";
import { useTranslation } from "@/lib/i18n/Context";
import { recordedDay } from "@/lib/invitation/dates";
import { formatUsd, orderTotal, readPrices, writeAmount } from "@/lib/pricing/prices";

/** Ce que l'exemple commande : l'erreur d'une virgule s'y voit tout de suite. */
const EXAMPLE = { guests: 150, cards: 100 };

/** Les tarifs, prêts à corriger dans les champs. */
function toDraft({ digital, print, cards }, locale) {
  return {
    digital: { price: writeAmount(digital.price, locale) },
    print: { price: writeAmount(print.price, locale), minimum: String(print.minimum) },
    cards: cards.map(({ quantity, price }) => ({
      id: String(quantity),
      quantity: String(quantity),
      price: writeAmount(price, locale),
    })),
  };
}

/** Une partie de la page, et la page du site où son prix se voit. */
function Section({ name, href, children }) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.admin.pricing.${key}`);
  return (
    <FormSection
      id={`pricing-${name}`}
      title={k(`${name}_title`)}
      hint={
        <>
          {k(`${name}_hint`)}{" "}
          <Link href={href} target="_blank" className="link whitespace-nowrap">
            {k("see_site")}
          </Link>
        </>
      }
    >
      {children}
    </FormSection>
  );
}

/**
 * Les tarifs du site. Chaque prix montre ce qu'il donne pendant la saisie ; les
 * refus s'affichent sous leur champ, avant tout envoi, et le serveur les
 * vérifie de nouveau (voir readPrices).
 *
 * @param {object} props.prices            tarifs enregistrés, ou ceux d'origine
 * @param {Date | null} props.updatedAt    dernière modification
 * @param {boolean} props.canSave          la base peut les enregistrer
 */
export default function PricingForm({ prices: saved, updatedAt, canSave }) {
  const { t, locale } = useTranslation();
  const k = (key) => t(`portal.admin.pricing.${key}`);
  const router = useRouter();
  const act = useAction();
  const [draft, setDraft] = useState(() => toDraft(saved, locale));
  const [isChecked, setIsChecked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { prices, refusals } = readPrices(draft);
  const refusalOf = (field) => (isChecked ? refusals[field] : undefined);

  /** Montant d'une commande au prix saisi, ou ce que le site affiche sans prix. */
  function example(format, text, quantity) {
    if (refusals[`${format}.price`]) return undefined;
    const { price } = prices[format];
    if (price === null) return k("on_request");
    return k(text)
      .replace("{n}", formatCount(quantity, locale))
      .replace("{total}", formatUsd(orderTotal(quantity, price), locale));
  }

  function change(format, changes) {
    setDraft((current) => ({ ...current, [format]: { ...current[format], ...changes } }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (Object.keys(refusals).length > 0) {
      flushSync(() => {
        setIsChecked(true);
        setDraft((current) => ({
          ...current,
          cards: current.cards.map((lot) => ({ ...lot, isNew: false })),
        }));
      });
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    setIsSaving(true);
    if (await act(() => savePrices(draft))) {
      toast.success(k("saved"));
      setIsChecked(false);
      // Rangés et écrits comme le site les montre, sauf si la saisie a repris.
      setDraft((current) => (current === draft ? toDraft(prices, locale) : current));
      router.refresh();
    }
    setIsSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Section name="digital" href="/#request">
        <PricingField
          name="digital.price"
          label={k("digital_price")}
          value={draft.digital.price}
          onChange={(price) => change("digital", { price })}
          hint={example("digital", "digital_example", EXAMPLE.guests)}
          refusal={refusalOf("digital.price")}
          isAmount
          className="max-w-64"
        />
      </Section>

      <Section name="print" href="/stationery">
        <div className="grid max-w-xl gap-6 sm:grid-cols-2">
          <PricingField
            name="print.price"
            label={k("print_price")}
            value={draft.print.price}
            onChange={(price) => change("print", { price })}
            hint={example(
              "print",
              "print_example",
              Math.max(EXAMPLE.cards, prices.print.minimum),
            )}
            refusal={refusalOf("print.price")}
            isAmount
          />
          <PricingField
            name="print.minimum"
            label={k("print_minimum")}
            value={draft.print.minimum}
            onChange={(minimum) => change("print", { minimum })}
            hint={k("print_minimum_hint")}
            refusal={refusalOf("print.minimum")}
          />
        </div>
      </Section>

      <Section name="cards" href="/business-cards">
        <CardLots
          lots={draft.cards}
          onChange={(cards) => setDraft((current) => ({ ...current, cards }))}
          refusalOf={refusalOf}
        />
      </Section>

      <ActionBar>
        {updatedAt && (
          <p className="mr-auto text-sm text-ink-400">
            {k("updated").replace("{date}", recordedDay(updatedAt, locale, { month: "long" }))}
          </p>
        )}
        <Button type="submit" disabled={isSaving || !canSave}>
          {isSaving && <Loader2 className="animate-spin" aria-hidden="true" />}
          {t("common.save")}
        </Button>
      </ActionBar>
    </form>
  );
}
