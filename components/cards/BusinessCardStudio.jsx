"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";

import CardFields from "@/components/cards/CardFields";
import CardFiles from "@/components/cards/CardFiles";
import CardPreview from "@/components/cards/CardPreview";
import { useCardQr } from "@/components/cards/useCardQr";
import Choices from "@/components/common/Choices";
import Field from "@/components/common/Field";
import PaperChoice from "@/components/stationery/PaperChoice";
import ShareTemplateButton from "@/components/templates/ShareTemplateButton";
import { Button } from "@/components/ui/button";
import {
  cardImageSlots,
  cardToQuery,
  cardTokens,
  isEmptyCard,
  normalizeCard,
} from "@/lib/cards/fields";
import { cardOrderMessage } from "@/lib/cards/order";
import { SAMPLE_CARD } from "@/lib/cards/sample";
import { publicTemplatePath } from "@/lib/catalog/mediums";
import { formatCount } from "@/lib/i18n/config";
import { useTranslation } from "@/lib/i18n/Context";
import { dotted } from "@/lib/i18n/typography";
import { formatUsd } from "@/lib/pricing/prices";
import { mainPiece, withPhotos } from "@/lib/print/config";
import { formatDimensions } from "@/lib/print/formats";
import { availableFinishes } from "@/lib/print/options";
import { whatsappLink } from "@/lib/site";

/** Une valeur qui attend une pause : la carte ne se redessine pas à chaque lettre. */
function useSettled(value, delay = 220) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

/**
 * La page d'une carte de visite : le client écrit ses informations, voit sa
 * carte changer, choisit papier et quantité, puis commande sur WhatsApp. Le
 * message porte tout ce qu'il a saisi et un lien qui rouvre sa carte. Tant que
 * rien n'est saisi, la carte montre un exemple.
 *
 * @param {object} props.template       `{ id, name, config }`
 * @param {object} [props.initialCard]  informations lues dans l'adresse
 * @param {boolean} [props.canDownloadFiles]
 * @param {string} props.pageUrl        adresse de la page, sans paramètres
 * @param {Array<{ quantity: number, price: number|null }>} props.lots
 *   quantités proposées et leur prix (`cards`, lib/pricing/prices.js)
 */
export default function BusinessCardStudio({
  template,
  initialCard = null,
  canDownloadFiles = false,
  pageUrl,
  lots,
}) {
  const { t, locale } = useTranslation();
  const c = (key) => t(`business_cards.${key}`);
  const [draft, setDraft] = useState(() => normalizeCard(initialCard));
  const [logo, setLogo] = useState("");
  const [photo, setPhoto] = useState("");
  const [paper, setPaper] = useState(template.config.paper);
  const [wanted, setWanted] = useState(lots[0].quantity);

  const card = normalizeCard(draft);
  const empty = isEmptyCard(card);
  // La pause porte sur le texte, stable d'un rendu à l'autre, pas sur l'objet.
  const settled = useSettled(JSON.stringify(empty ? SAMPLE_CARD : card));
  const shown = useMemo(() => JSON.parse(settled), [settled]);
  const qr = useCardQr(shown);
  const event = useMemo(() => ({ tokens: cardTokens(shown, { logo }) }), [shown, logo]);
  const config = useMemo(
    () => (photo ? withPhotos(template.config, [photo]) : template.config),
    [photo, template.config],
  );
  const slots = useMemo(() => cardImageSlots(template.config), [template.config]);

  const { format } = mainPiece(template.config);
  if (!format) return null;

  const finishes = availableFinishes(template.config.finishes);
  const { quantity, price } = lots.find((lot) => lot.quantity === wanted) ?? lots[0];
  const query = cardToQuery(card);
  const orderHref = whatsappLink(
    cardOrderMessage(
      {
        template,
        format,
        paper,
        quantity,
        price,
        card,
        logo: Boolean(logo),
        photo: Boolean(photo),
        url: query ? `${pageUrl}?${query}` : pageUrl,
      },
      { t, locale },
    ),
  );

  function reset() {
    setDraft(normalizeCard(null));
    setLogo("");
    setPhoto("");
  }

  return (
    <div className="group/studio grid items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <CardPreview
        config={config}
        event={event}
        qr={qr}
        paper={paper}
        label={c("mockup_label").replace("{name}", template.name)}
        className="sticky top-16 z-20 -mx-5 min-w-0 max-lg:group-has-[input:focus]/studio:static max-lg:[@media(max-height:30rem)]:static sm:-mx-8 lg:top-24 lg:mx-0 lg:flex lg:min-h-[min(38rem,calc(100svh-8rem))] lg:flex-col"
      />

      <div className="min-w-0">
        <h1 id="page-title" className="display-2 text-ink-50">
          {template.name}
        </h1>
        <p data-numeric className="mt-3 text-ink-300">
          {dotted([c("single"), formatDimensions(format.trim)])}
        </p>
        <p className="mt-6 leading-relaxed text-pretty text-ink-100">{c("intro")}</p>

        <form className="mt-9 grid gap-9" onSubmit={(event_) => event_.preventDefault()}>
          <CardFields
            card={draft}
            onCard={setDraft}
            slots={slots}
            logo={logo}
            onLogo={setLogo}
            photo={photo}
            onPhoto={setPhoto}
            touched={!empty || Boolean(logo || photo)}
            onReset={reset}
          />
          <Field label={t("stationery.paper_label")}>
            <PaperChoice value={paper} onChange={setPaper} />
          </Field>
          {finishes.length > 0 && (
            <Field label={t("stationery.finishes_label")}>
              <p className="text-ink-300">
                {finishes.map(({ id }) => t(`stationery.finishes.${id}`)).join(", ")}
              </p>
            </Field>
          )}
          <Field label={c("quantity_label")}>
            <Choices
              label={c("quantity_label")}
              value={quantity}
              onChange={setWanted}
              options={lots.map((lot) => ({
                value: lot.quantity,
                label: c("quantity").replace("{n}", formatCount(lot.quantity, locale)),
              }))}
            />
          </Field>

          <div className="border-t border-ink-700 pt-7">
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="numeral text-5xl text-ink-50">
                {price === null ? t("common.price_on_request") : formatUsd(price, locale)}
              </span>
              <span data-numeric className="text-ink-300">
                {c("price_label").replace("{quantity}", formatCount(quantity, locale))}
              </span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-pretty text-ink-300">
              {c(price === null ? "price_on_request_note" : "price_note")}
            </p>
            <Button asChild size="lg" className="mt-6 w-full">
              <a href={orderHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden="true" />
                {c("order_cta")}
              </a>
            </Button>
            <p className="mt-3 text-sm leading-relaxed text-pretty text-ink-400">{c("order_note")}</p>
          </div>

          {canDownloadFiles && (
            <CardFiles
              templateId={template.id}
              foil={finishes.some((finish) => finish.layer === "foil")}
              content={{ card: empty ? SAMPLE_CARD : card, logo, photo }}
            />
          )}
        </form>

        <div className="mt-6 flex justify-end">
          <ShareTemplateButton
            template={{ id: template.id, name: template.name }}
            path={publicTemplatePath("card", template.id)}
            variant="button"
          />
        </div>
      </div>
    </div>
  );
}
