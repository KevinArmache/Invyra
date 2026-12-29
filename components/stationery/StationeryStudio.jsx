"use client";

import { useState } from "react";
import Link from "next/link";
import { FileDown, MessageCircle, UserRound } from "lucide-react";

import Field from "@/components/common/Field";
import FormatGuide from "@/components/stationery/FormatGuide";
import PaperChoice from "@/components/stationery/PaperChoice";
import PaperStage from "@/components/stationery/PaperStage";
import ShareTemplateButton from "@/components/templates/ShareTemplateButton";
import { Button } from "@/components/ui/button";
import { publicTemplatePath } from "@/lib/catalog/mediums";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";
import { formatUsd } from "@/lib/pricing/prices";
import { fillPrices } from "@/lib/pricing/texts";
import { mainPiece } from "@/lib/print/config";
import { availableFinishes } from "@/lib/print/options";
import { SAMPLE_GUEST } from "@/lib/print/sample";
import { whatsappLink } from "@/lib/site";

/**
 * La page d'une invitation papier : la carte sous la lampe, à ouvrir et à
 * retourner, puis son papier, son prix et la commande.
 *
 * @param {object} props.template  `{ id, name, category, config }`
 * @param {object} props.event     événement fictif (samplePrintEvent)
 * @param {string} [props.qr]      SVG du code d'exemple
 * @param {boolean} [props.canCreate]  droit de créer un événement
 * @param {string} props.pageUrl   adresse de la page, citée dans la commande
 * @param {object} props.prices    les tarifs (lib/pricing/prices.js)
 */
export default function StationeryStudio({
  template,
  event,
  qr,
  canCreate = false,
  pageUrl,
  prices,
}) {
  const { t, locale } = useTranslation();
  const s = (key) => t(`stationery.${key}`);
  const [paper, setPaper] = useState(template.config.paper);
  const [named, setNamed] = useState(true);
  const { format } = mainPiece(template.config);
  if (!format) return null;

  const finishes = availableFinishes(template.config.finishes);
  const formatName = s(`formats.${format.id}`);
  const price = prices.print.price === null ? null : formatUsd(prices.print.price, locale);
  const orderHref = whatsappLink(
    s("order_message")
      .replace("{name}", template.name)
      .replace("{format}", formatName)
      .replace("{paper}", s(`papers.${paper}.name`))
      .replace("{price}", price ? s("order_price").replace("{price}", price) : t("common.price_ask"))
      .replace("{url}", pageUrl),
  );

  return (
    <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <PaperStage
        config={template.config}
        event={event}
        guestName={named ? SAMPLE_GUEST : ""}
        qr={qr}
        paper={paper}
        label={s("mockup_label").replace("{name}", template.name)}
        className="-mx-5 bg-ink-950 sm:-mx-8 lg:sticky lg:top-24 lg:mx-0 lg:min-h-[min(40rem,calc(100svh-8rem))]"
      >
        <Button variant="outline" size="sm" onClick={() => setNamed((value) => !value)}>
          <UserRound aria-hidden="true" />
          {s(named ? "named_off" : "named_on")}
        </Button>
      </PaperStage>

      <div className="min-w-0">
        <h1 id="page-title" className="display-2 text-ink-50">
          {template.name}
        </h1>
        <p className="mt-3 text-ink-300">
          {dotted([formatName, template.category && t(`common.categories.${template.category}`)])}
        </p>
        <p className="mt-6 leading-relaxed text-pretty text-ink-100">
          {s(`family_desc.${format.family}`)}
        </p>

        <div className="mt-9 grid gap-8">
          <Field label={s("paper_label")}>
            <PaperChoice value={paper} onChange={setPaper} />
          </Field>
          {finishes.length > 0 && (
            <Field label={s("finishes_label")}>
              <p className="text-ink-300">
                {finishes.map(({ id }) => s(`finishes.${id}`)).join(", ")}
              </p>
            </Field>
          )}
          <Field label={s("format_label")}>
            <FormatGuide format={format} />
          </Field>
        </div>

        <div className="mt-9 border-t border-ink-700 pt-7">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="numeral text-6xl text-ink-50">
              {price ?? t("common.price_on_request")}
            </span>
            {price && <span className="text-ink-300">{s("price_unit")}</span>}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-pretty text-ink-300">
            {fillPrices(s("order_note"), prices, locale)}
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Button asChild size="lg" className="sm:col-span-2">
              <a href={orderHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden="true" />
                {s("order_cta")}
              </a>
            </Button>
            <Button asChild variant="outline" className={canCreate ? "" : "sm:col-span-2"}>
              <a href={`${publicTemplatePath("print", template.id)}/proof`} download>
                <FileDown aria-hidden="true" />
                {s("proof_cta")}
              </a>
            </Button>
            {canCreate && (
              <Button asChild variant="outline">
                <Link href="/dashboard/events/new">{s("create_cta")}</Link>
              </Button>
            )}
          </div>
          <div className="mt-6 flex justify-end">
            <ShareTemplateButton
              template={{ id: template.id, name: template.name }}
              path={publicTemplatePath("print", template.id)}
              variant="button"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
