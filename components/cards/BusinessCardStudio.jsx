"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, FileDown, Loader2, MessageCircle, RotateCcw, Sparkles, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PaperCard from "@/components/stationery/PaperCard";
import PaperFace from "@/components/stationery/PaperFace";
import CardVotes from "@/components/templates/CardVotes";
import ShareTemplateButton from "@/components/templates/ShareTemplateButton";
import ImagePicker from "@/components/cards/ImagePicker";
import { useCardQr } from "@/components/cards/useCardQr";
import { CARD_FIELDS, cardImageSlots, cardToQuery, cardTokens, isEmptyCard, normalizeCard } from "@/lib/cards/fields";
import { SAMPLE_CARD } from "@/lib/cards/sample";
import { mainPiece, withPhotos } from "@/lib/print/config";
import { formatDimensions } from "@/lib/print/formats";
import { availableFinishes, availablePapers } from "@/lib/print/options";
import { downloadFile } from "@/lib/download";
import { BUSINESS_CARD_QUANTITIES, businessCardPrice, formatUsd, whatsappLink } from "@/lib/site";
import { useTranslation } from "@/lib/i18n/Context";

/** Valeur qui ne suit `value` qu'après une pause : l'aperçu ne se recharge pas à chaque lettre. */
function useSettled(value, delay = 220) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

/** Largeur des champs dans la grille du formulaire. */
const WIDE_FIELDS = new Set(["name", "tagline", "email", "email2", "address"]);

/**
 * Page d'un modèle de carte de visite : le client saisit ses informations
 * et voit sa carte se mettre à jour (recto, verso, QR code de contact),
 * ajoute son logo ou sa photo pour l'aperçu, choisit papier et quantité,
 * puis commande sur WhatsApp. Le message porte toutes ses informations et
 * un lien qui rouvre exactement sa carte.
 *
 * Tant que rien n'est saisi, la carte montre le titulaire d'exemple.
 *
 * Avec le droit « stationery.files », les fichiers d'imprimerie de cette
 * carte s'y ajoutent (bon à tirer, fichier HD, planche), logo et photo compris.
 *
 * @param {object} props.template     `{ id, name, config }` (config normalisée)
 * @param {object} [props.initialCard]  informations lues dans l'adresse
 * @param {object} [props.votes]      `{ likes, dislikes, myVote }`
 * @param {boolean} [props.canDownloadFiles]
 * @param {string} props.pageUrl      adresse publique de la page, sans paramètres
 */
export default function BusinessCardStudio({
  template,
  initialCard = null,
  votes = null,
  isAuthenticated = false,
  canDownloadFiles = false,
  pageUrl,
}) {
  const { t, locale } = useTranslation();
  const c = (key) => t(`business_cards.${key}`);
  const s = (key) => t(`stationery.${key}`);
  const { format } = mainPiece(template.config);

  const [card, setCard] = useState(() => normalizeCard(initialCard));
  const [logo, setLogo] = useState("");
  const [photo, setPhoto] = useState("");
  const [paper, setPaper] = useState(template.config.paper ?? "matte");
  const [quantity, setQuantity] = useState(BUSINESS_CARD_QUANTITIES[0]);
  const [flipped, setFlipped] = useState(false);
  const [downloading, setDownloading] = useState(null);

  const slots = useMemo(() => cardImageSlots(template.config), [template.config]);
  const papers = availablePapers();
  const finishes = availableFinishes(template.config.finishes);

  // Ce que montre l'aperçu : l'exemple tant que rien n'est saisi. La pause
  // porte sur le texte (stable d'un rendu à l'autre), pas sur l'objet.
  const pristine = isEmptyCard(card);
  const settledKey = useSettled(JSON.stringify(pristine ? SAMPLE_CARD : normalizeCard(card)));
  const shown = useMemo(() => JSON.parse(settledKey), [settledKey]);
  const qr = useCardQr(shown);
  const event = useMemo(() => ({ tokens: cardTokens(shown, { logo }) }), [shown, logo]);
  const config = useMemo(
    () => (photo ? withPhotos(template.config, [photo]) : template.config),
    [photo, template.config],
  );

  if (!format) return null;

  const ratio = format.trim.width / format.trim.height;
  const price = businessCardPrice(quantity);
  const priceLabel = price ? formatUsd(price, locale) : c("price_on_request");
  const filled = normalizeCard(card);
  const query = cardToQuery(filled);
  const cardUrl = query ? `${pageUrl}?${query}` : pageUrl;

  const orderHref = whatsappLink(
    [
      c("order.intro"),
      "",
      c("order.model").replace("{name}", template.name).replace("{format}", formatDimensions(format.trim)),
      c("order.paper").replace("{paper}", s(`papers.${paper}.name`)),
      c("order.quantity").replace("{quantity}", String(quantity)),
      price ? c("order.price").replace("{price}", priceLabel) : c("order.price_ask"),
      "",
      ...(pristine
        ? [c("order.no_details")]
        : CARD_FIELDS.filter(({ key }) => filled[key]).map(
            ({ key }) => `${c(`fields.${key}.label`)} : ${filled[key]}`,
          )),
      ...(logo || photo
        ? ["", c(logo && photo ? "order.both_attached" : photo ? "order.photo_attached" : "order.logo_attached")]
        : []),
      "",
      c("order.link").replace("{url}", cardUrl),
    ].join("\n"),
  );

  function update(key, value) {
    setCard((current) => ({ ...current, [key]: value }));
  }

  function reset() {
    setCard(normalizeCard(null));
    setLogo("");
    setPhoto("");
  }

  async function download(key, search) {
    setDownloading(key);
    try {
      await downloadFile(`/dashboard/templates/${template.id}/print?${search}`, `${key}.pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ card: pristine ? SAMPLE_CARD : filled, logo, photo }),
      });
    } catch {
      toast.error(t("invite.pdf_error"));
    } finally {
      setDownloading(null);
    }
  }

  const adminFiles = [
    { key: "proof", search: "mode=proof" },
    { key: "print_single", search: "mode=print&layout=single" },
    { key: "print_a4", search: "mode=print&layout=a4" },
    { key: "print_sra3", search: "mode=print&layout=sra3" },
  ];
  if (finishes.some((finish) => finish.layer === "foil")) {
    adminFiles.push({ key: "layer_foil", search: "mode=print&layout=sra3&layer=foil" });
  }

  return (
    <section className="relative isolate px-4 pt-24 pb-16 sm:px-6 sm:pt-28 lg:px-8 lg:pt-32 lg:pb-24">
      <div aria-hidden="true" className="grain pointer-events-none absolute inset-x-0 top-0 -z-10 h-[44rem] overflow-hidden">
        <div
          className="animate-drift absolute -top-48 left-1/3 h-[34rem] w-[54rem] -translate-x-1/2 rounded-full opacity-70"
          style={{
            background:
              "radial-gradient(ellipse 50% 50% at 50% 50%, color-mix(in oklch, var(--gold) 12%, transparent), transparent 70%)",
          }}
        />
      </div>

      <div className="mx-auto max-w-7xl">
        <nav aria-label={t("templates_page.breadcrumb_label")} className="animate-rise">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-ink-400">
            <li>
              <Link href="/" className="transition-colors hover:text-gold">
                {t("templates_page.breadcrumb_home")}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3 w-3" />
            </li>
            <li>
              <Link href="/business-cards" className="transition-colors hover:text-gold">
                {c("breadcrumb")}
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3 w-3" />
            </li>
            <li aria-current="page" className="truncate text-ink-100">
              {template.name}
            </li>
          </ol>
        </nav>

        <div className="mt-6 grid items-start gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
          {/* ── Aperçu : collé en haut pendant la saisie ─────────────────── */}
          <div className="sticky top-14 z-20 -mx-4 min-w-0 border-b border-border/60 bg-background/90 px-4 pt-3 pb-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:top-24 lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            <div
              className="relative overflow-hidden rounded-2xl border border-border/60 px-[7%] py-[5%] lg:py-[11%]"
              style={{
                background:
                  "radial-gradient(90% 80% at 50% 25%, color-mix(in oklch, var(--gold) 9%, var(--ink-850)), var(--ink-900) 78%)",
              }}
            >
              <div className="grain pointer-events-none absolute inset-0" aria-hidden="true" />
              <div
                className="relative mx-auto w-[min(100%,calc(24svh*var(--card-ratio)))] lg:w-full lg:max-w-[min(100%,calc(42svh*var(--card-ratio)))]"
                style={{ "--card-ratio": ratio }}
              >
                <PaperCard
                  config={config}
                  event={event}
                  qr={qr}
                  paper={paper}
                  flipped={flipped}
                  interactive
                  lazy={false}
                  rounded={(template.config.finishes ?? []).includes("rounded-corners")}
                  label={c("mockup_label").replace("{name}", template.name)}
                />
              </div>
            </div>

            <div className="mt-3 flex items-center justify-center gap-2">
              <div role="group" aria-label={s("faces_label")} className="inline-flex rounded-full border border-border p-1">
                {[false, true].map((back) => (
                  <button
                    key={String(back)}
                    type="button"
                    onClick={() => setFlipped(back)}
                    aria-pressed={flipped === back}
                    className={`rounded-full px-4 py-1 text-xs transition-colors duration-300 ${
                      flipped === back ? "bg-gold/15 text-ink-50" : "text-ink-400 hover:text-ink-100"
                    }`}
                  >
                    {s(`faces.${back ? "back" : "front"}`)}
                  </button>
                ))}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFlipped((value) => !value)}
                className="text-ink-400"
                aria-label={s("flip_card")}
              >
                <RotateCcw />
                <span className="hidden sm:inline">{s("flip_card")}</span>
              </Button>
            </div>

            {/* Recto et verso côte à côte (grand écran). */}
            <ul className="mt-6 hidden grid-cols-2 gap-4 lg:grid" aria-label={s("faces_label")}>
              {format.faces.map((face) => (
                <li key={face}>
                  <button
                    type="button"
                    onClick={() => setFlipped(face === "back")}
                    className="group block w-full text-left focus-visible:outline-none"
                  >
                    <span className="block overflow-hidden rounded-[3px] shadow-[0_8px_20px_-10px_rgb(0_0_0/0.8)] ring-1 ring-white/10 transition-transform duration-500 group-hover:-translate-y-1 group-focus-visible:ring-2 group-focus-visible:ring-gold">
                      <PaperFace config={config} face={face} event={event} qr={qr} animated={false} lazy={false} />
                    </span>
                    <span className="mt-2 block text-center text-[11px] text-ink-400 group-hover:text-ink-100">
                      {s(`faces.${face}`)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* ── Personnalisation et commande ─────────────────────────────── */}
          <div className="min-w-0">
            <p className="animate-rise eyebrow text-gold/80">
              {c("eyebrow_single")} · <span data-numeric>{formatDimensions(format.trim)}</span>
            </p>
            <h1
              className="animate-rise mt-3 text-4xl leading-tight text-balance text-ink-50 sm:text-5xl"
              style={{ "--rise-delay": "80ms" }}
            >
              {template.name}
            </h1>
            <hr className="rule-gold-left animate-draw-x mt-5 w-20" style={{ "--rise-delay": "260ms" }} />
            <p className="animate-rise mt-5 leading-relaxed text-pretty text-ink-300" style={{ "--rise-delay": "160ms" }}>
              {c("intro")}
            </p>

            <form
              className="animate-rise mt-8 space-y-8"
              style={{ "--rise-delay": "220ms" }}
              onSubmit={(submitEvent) => submitEvent.preventDefault()}
            >
              <fieldset>
                <div className="flex items-baseline justify-between gap-3">
                  <legend className="eyebrow">{c("details_label")}</legend>
                  {!pristine && (
                    <button
                      type="button"
                      onClick={reset}
                      className="inline-flex items-center gap-1 text-xs text-ink-400 transition-colors hover:text-gold"
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {c("reset")}
                    </button>
                  )}
                </div>
                <p className="mt-2 text-xs text-ink-400">{c("details_hint")}</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {CARD_FIELDS.map((field) => (
                    <div key={field.key} className={`grid gap-1.5 ${WIDE_FIELDS.has(field.key) ? "sm:col-span-2" : ""}`}>
                      <Label htmlFor={`card-${field.key}`}>{c(`fields.${field.key}.label`)}</Label>
                      <Input
                        id={`card-${field.key}`}
                        name={field.key}
                        type={field.type ?? "text"}
                        inputMode={field.type === "tel" ? "tel" : field.type === "email" ? "email" : undefined}
                        autoComplete={field.autoComplete ?? "off"}
                        maxLength={field.max}
                        value={card[field.key]}
                        placeholder={SAMPLE_CARD[field.key]}
                        onChange={(changeEvent) => update(field.key, changeEvent.target.value)}
                        className="h-10"
                      />
                    </div>
                  ))}
                </div>
              </fieldset>

              {(slots.logo || slots.photo) && (
                <div className="grid gap-6 sm:grid-cols-2">
                  {slots.photo && <ImagePicker kind="photo" value={photo} onChange={setPhoto} />}
                  {slots.logo && <ImagePicker kind="logo" value={logo} onChange={setLogo} />}
                </div>
              )}

              <fieldset>
                <legend className="eyebrow">{s("paper_label")}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {papers.map((option) => {
                    const active = option.id === paper;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setPaper(option.id)}
                        aria-pressed={active}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors duration-300 ${
                          active
                            ? "border-gold bg-gold/10 text-ink-50"
                            : "border-border text-ink-400 hover:border-gold/30 hover:text-ink-100"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 rounded-full ring-1 ring-black/20"
                          style={{ background: option.tint }}
                        />
                        {s(`papers.${option.id}.name`)}
                        <span data-numeric className="text-ink-400">{option.weight} g</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-ink-400">{s(`papers.${paper}.desc`)}</p>
              </fieldset>

              {finishes.length > 0 && (
                <div>
                  <p className="eyebrow">{s("finishes_label")}</p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {finishes.map((finish) => (
                      <li
                        key={finish.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-gold/5 px-3 py-1 text-xs text-gold"
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {s(`finishes.${finish.id}`)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <fieldset>
                <legend className="eyebrow">{c("quantity_label")}</legend>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {BUSINESS_CARD_QUANTITIES.map((option) => {
                    const active = option === quantity;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setQuantity(option)}
                        aria-pressed={active}
                        className={`rounded-lg border px-2 py-2.5 text-sm transition-colors duration-300 ${
                          active
                            ? "border-gold bg-gold/10 text-ink-50"
                            : "border-border text-ink-300 hover:border-gold/30 hover:text-ink-100"
                        }`}
                      >
                        <span data-numeric className="block">{option}</span>
                        <span className="block text-[11px] text-ink-400">{c("cards_unit")}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="rounded-xl border border-border/60 bg-ink-850/60 p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm text-ink-300">
                    {c("price_label").replace("{quantity}", String(quantity))}
                  </p>
                  <p data-numeric className={price ? "text-2xl text-ink-50" : "text-base text-gold"}>
                    {priceLabel}
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-400">
                  {price ? c("price_note") : c("price_on_request_note")}
                </p>
              </div>

              <div className="space-y-3">
                <Button asChild size="lg" className="h-12 w-full">
                  <a href={orderHref} target="_blank" rel="noopener noreferrer">
                    <MessageCircle />
                    {c("order_cta")}
                  </a>
                </Button>
                <p className="text-xs leading-relaxed text-ink-400">{c("order_note")}</p>
              </div>

              {canDownloadFiles && (
                <div className="rounded-xl border border-dashed border-gold/30 p-4">
                  <p className="eyebrow">{c("admin_files_title")}</p>
                  <p className="mt-1 text-xs text-ink-400">{c("admin_files_desc")}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {adminFiles.map((file) => (
                      <Button
                        key={file.key}
                        type="button"
                        size="sm"
                        variant={file.key === "print_sra3" ? "default" : "outline"}
                        onClick={() => download(file.key, file.search)}
                        disabled={downloading !== null}
                      >
                        {downloading === file.key ? <Loader2 className="animate-spin" /> : <FileDown />}
                        {s(`files.${file.key}`)}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-5">
                {votes ? (
                  <CardVotes templateId={template.id} initial={votes} isAuthenticated={isAuthenticated} />
                ) : (
                  <span />
                )}
                <ShareTemplateButton
                  template={{ id: template.id, name: template.name }}
                  path={`/business-cards/${template.id}`}
                  variant="button"
                />
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
