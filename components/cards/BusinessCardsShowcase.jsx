"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import StationeryGrid from "@/components/stationery/StationeryGrid";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Section « Cartes de visite » de l'accueil : quelques modèles (coups de
 * cœur d'un admin, sinon les modèles publiés), posés recto et verso sur
 * une table. La collection complète, et la personnalisation, vivent sur
 * /business-cards.
 *
 * @param {string} [props.qr]  SVG du QR code de contact d'exemple
 */
export default function BusinessCardsShowcase({ templates, qr = null }) {
  const { t } = useTranslation();
  if (!templates || templates.length === 0) return null;
  const points = t("landing.business_cards.points");

  return (
    <section
      id="business-cards"
      aria-labelledby="business-cards-title"
      className="relative scroll-mt-20 overflow-hidden border-t border-border/60 px-4 py-24 sm:px-6 lg:px-8 lg:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[30rem]"
        style={{
          background:
            "radial-gradient(ellipse 45% 50% at 50% 0%, color-mix(in oklch, var(--gold) 8%, transparent), transparent 70%)",
        }}
      />
      <div className="mx-auto max-w-7xl">
        <header data-reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-gold/80">{t("landing.business_cards.eyebrow")}</p>
          <h2
            id="business-cards-title"
            className="mt-4 text-4xl leading-tight text-balance text-ink-50 sm:text-5xl"
          >
            {t("landing.business_cards.title")}
            <em className="text-gold not-italic">{t("landing.business_cards.title_highlight")}</em>
          </h2>
          <hr className="rule-gold mx-auto mt-7 w-24" />
          <p className="mt-7 text-lg leading-relaxed text-pretty text-ink-300">
            {t("landing.business_cards.subtitle")}
          </p>
          {Array.isArray(points) && (
            <ul className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-ink-300">
              {points.map((point) => (
                <li key={point} className="inline-flex items-center gap-2">
                  <Check className="h-4 w-4 text-gold" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          )}
        </header>

        <div className="mt-16">
          <StationeryGrid templates={templates} qr={qr} medium="card" />
        </div>

        <div data-reveal className="mt-12 flex justify-center">
          <Button asChild variant="outline" size="lg" className="group">
            <Link href="/business-cards">
              {t("landing.business_cards.view_all")}
              <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
