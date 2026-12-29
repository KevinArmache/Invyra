import { DIGITAL_PRICE_USD, PRINT_MIN_QUANTITY, PRINT_PRICE_USD, formatUsd } from "@/lib/site";

/** Les questions de l'accueil. Les prix viennent de lib/site.js. */
export function faqItems({ t, locale }) {
  const values = {
    digital: formatUsd(DIGITAL_PRICE_USD, locale),
    print: formatUsd(PRINT_PRICE_USD, locale),
    min: String(PRINT_MIN_QUANTITY),
  };
  return t("home.faq.items").map(({ q, a }) => ({
    q,
    a: a.replace(/\{(\w+)\}/g, (text, key) => values[key] ?? text),
  }));
}
