import { IdCard, MessageCircle, PenLine, Printer, ScanLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getTranslations } from "@/lib/i18n/server";
import { whatsappLink } from "@/lib/site";

const STEP_ICONS = [IdCard, PenLine, ScanLine, Printer];

/**
 * Bas des pages de cartes de visite : les étapes d'une commande, puis
 * l'appel à une carte sur mesure (logo, charte, idée du client), traité sur
 * WhatsApp.
 */
export default async function BusinessCardSteps() {
  const { t } = await getTranslations();
  const steps = t("business_cards.steps.items");

  return (
    <section
      aria-labelledby="business-card-steps-title"
      className="relative border-t border-border/60 px-4 py-20 sm:px-6 lg:px-8 lg:py-28"
    >
      <div className="mx-auto max-w-6xl">
        <header data-reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-gold/80">{t("business_cards.steps.eyebrow")}</p>
          <h2
            id="business-card-steps-title"
            className="mt-4 text-3xl leading-tight text-balance text-ink-50 sm:text-4xl"
          >
            {t("business_cards.steps.title")}
          </h2>
        </header>

        {Array.isArray(steps) && (
          <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => {
              const Icon = STEP_ICONS[index] ?? IdCard;
              return (
                <li
                  key={step.title}
                  data-reveal
                  style={{ "--i": index }}
                  className="surface relative rounded-xl p-6"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/30 bg-gold/5">
                    <Icon className="h-5 w-5 text-gold" strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <p data-numeric className="mt-5 text-xs tracking-[0.2em] text-gold/80">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-1 text-xl text-ink-50">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-pretty text-ink-300">{step.desc}</p>
                </li>
              );
            })}
          </ol>
        )}

        <div
          data-reveal="scale"
          className="grain relative mt-16 overflow-hidden rounded-2xl border border-gold/20 bg-ink-850 px-6 py-12 text-center sm:px-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 60% 70% at 50% 0%, color-mix(in oklch, var(--gold) 14%, transparent), transparent 70%)",
            }}
          />
          <h2 className="relative mx-auto max-w-xl text-3xl leading-tight text-balance text-ink-50 sm:text-4xl">
            {t("business_cards.custom.title")}
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl leading-relaxed text-pretty text-ink-300">
            {t("business_cards.custom.desc")}
          </p>
          <Button asChild size="lg" className="relative mt-8 h-12 px-8">
            <a
              href={whatsappLink(t("business_cards.custom.message"))}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle />
              {t("business_cards.custom.cta")}
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
