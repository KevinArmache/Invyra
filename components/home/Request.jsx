"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";

import Choices from "@/components/common/Choices";
import Field from "@/components/common/Field";
import Lotus from "@/components/common/Lotus";
import RadioList from "@/components/common/RadioList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FORMATS, GUESTS_MAX, estimate } from "@/lib/home/estimate";
import { useTranslation } from "@/lib/i18n/Context";
import { formatCount } from "@/lib/i18n/config";
import { eventDayLabel } from "@/lib/invitation/dates";
import { formatUsd } from "@/lib/pricing/prices";
import { whatsappLink } from "@/lib/site";
import { TEMPLATE_CATEGORIES } from "@/lib/templates/categories";

/**
 * Le carton-réponse : quatre questions, le montant qui se calcule, et la
 * demande qui part sur WhatsApp, prête à envoyer. Rien n'est enregistré ici.
 *
 * @param {string} props.today  AAAA-MM-JJ, calculé par le serveur
 * @param {Record<string, number> | null} props.booked  jours déjà pris → événements,
 *   ou null si on ne le sait pas
 * @param {boolean} props.hasPaper  des invitations papier sont au catalogue
 * @param {object} props.prices  les tarifs (lib/pricing/prices.js)
 */
export default function Request({ today, booked, hasPaper, prices }) {
  const { t, locale } = useTranslation();
  const c = (key) => t(`home.request.${key}`);
  const [occasion, setOccasion] = useState("wedding");
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState("150");
  const [format, setFormat] = useState("digital");

  const { invited, quantity, price, total, raised } = estimate(
    { guests: Number(guests), format },
    prices,
  );
  const onRequest = price === null;
  const usd = (amount) =>
    amount === null ? t("common.price_on_request") : formatUsd(amount, locale);
  const count = (n) => formatCount(n, locale);
  const taken = booked ? (booked[date] ?? 0) : null;
  const asked = c(`${format}_count_${quantity === 1 ? "one" : "other"}`).replace(
    "{n}",
    count(quantity),
  );
  const detail = onRequest
    ? asked
    : c("at_price").replace("{count}", asked).replace("{price}", usd(price));

  const message = c("message")
    .replace("{occasion}", t(`common.categories.${occasion}`))
    .replace("{date}", eventDayLabel(date, locale) ?? c("date_open"))
    .replace("{guests}", count(invited))
    .replace("{format}", c(format))
    .replace(
      "{amount}",
      onRequest
        ? c("message_ask").replace("{count}", asked)
        : c("message_total").replace("{total}", usd(total)).replace("{detail}", detail),
    );

  const formats = FORMATS.filter((key) => key !== "print" || hasPaper);

  return (
    <div className="paper plate-lg filet p-6 shadow-elevation-3 sm:p-10">
      <Lotus className="mx-auto h-8 text-metal" />
      <h2 id="request-title" className="display-3 mt-4 text-center text-ink-50">
        {c("title")}
      </h2>
      <p className="mx-auto mt-3 max-w-md text-center text-[0.9375rem] leading-relaxed text-pretty text-ink-300">
        {c("text")}
      </p>

      <div className="mt-8 grid gap-7">
        <Field label={c("occasion")}>
          <Choices
            label={c("occasion")}
            value={occasion}
            onChange={setOccasion}
            options={TEMPLATE_CATEGORIES.map((key) => ({
              value: key,
              label: t(`common.categories.${key}`),
            }))}
          />
        </Field>

        <div className="grid gap-7 sm:grid-cols-2 sm:gap-6">
          <Field label={c("date")} htmlFor="request-date">
            <Input
              id="request-date"
              type="date"
              min={today}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              aria-describedby="request-date-hint"
              className="md:text-base"
            />
            <p
              id="request-date-hint"
              aria-live="polite"
              className={`text-xs leading-relaxed ${taken ? "font-medium text-caution" : "text-ink-400"}`}
            >
              {!date && c("date_hint")}
              {date && taken === 0 && c("date_free")}
              {taken === 1 && c("date_taken_one")}
              {taken > 1 && c("date_taken_many").replace("{n}", taken)}
            </p>
          </Field>

          <Field label={c("guests")} htmlFor="request-guests">
            <Input
              id="request-guests"
              type="number"
              inputMode="numeric"
              min={1}
              max={GUESTS_MAX}
              value={guests}
              onChange={(event) => setGuests(event.target.value)}
              className="md:text-base"
            />
            <input
              type="range"
              min={10}
              max={600}
              step={10}
              value={Math.min(600, Number(guests) || 10)}
              onChange={(event) => setGuests(event.target.value)}
              aria-label={c("guests")}
              className="mt-1 h-6 w-full cursor-pointer accent-ink-50"
            />
          </Field>
        </div>

        {formats.length > 1 && (
          <RadioList
            legend={c("format")}
            value={format}
            onChange={setFormat}
            options={formats.map((key) => ({
              value: key,
              label: c(key),
              description: c(`${key}_text`),
              aside: usd(prices[key].price),
            }))}
          />
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-6 border-t border-ink-700 pt-6">
        <p aria-live="polite">
          <span className="block text-sm text-ink-300">{c("estimate")}</span>
          <span className="numeral mt-1 block text-6xl text-ink-50">{usd(total)}</span>
          <span className="mt-2 block text-[0.8125rem] text-ink-300">
            {detail}
            {raised && <span className="block text-caution">{c("minimum").replace("{n}", count(quantity))}</span>}
          </span>
        </p>
        <Button asChild size="lg" className="max-sm:w-full">
          <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden="true" />
            {c("submit")}
          </a>
        </Button>
      </div>
    </div>
  );
}
