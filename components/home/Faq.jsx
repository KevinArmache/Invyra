import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

/**
 * Questions fréquentes, à côté du carton-réponse.
 *
 * @param {Array<{ q: string, a: string }>} props.items  voir lib/home/faq.js
 */
export default function Faq({ title, items }) {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="surface scroll-mt-24 bg-ink-900/92 px-5 pt-7 pb-3 sm:px-8 sm:pt-9 sm:pb-5"
    >
      <h2 id="faq-title" className="display-3 text-ink-50">
        {title}
      </h2>
      <Accordion type="single" collapsible className="mt-6 border-t border-ink-700">
        {items.map(({ q, a }) => (
          <AccordionItem key={q} value={q}>
            <AccordionTrigger className="py-4">{q}</AccordionTrigger>
            <AccordionContent>{a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
