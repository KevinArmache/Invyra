import { availableFinishes, availablePapers } from "@/lib/print/options";

/** « coton, vergé, nacré » : une liste dans une phrase, sans majuscules. */
const inline = (names) => names.map((name) => name.toLowerCase()).join(", ");

/**
 * Ce que comprend une invitation papier : formats, papiers, finitions, nom et
 * code. Papiers et finitions viennent de lib/print/options.js : retirer l'un
 * d'eux de la vente le retire d'ici.
 */
export default function PaperFacts({ t }) {
  const f = (key) => t(`stationery.facts.${key}`);
  const papers = availablePapers();
  const weights = papers.map(({ weight }) => weight);

  const facts = [
    { key: "formats", text: f("formats_text") },
    {
      key: "papers",
      text: f("papers_text")
        .replace("{names}", inline(papers.map(({ id }) => t(`stationery.papers.${id}.name`))))
        .replace("{min}", String(Math.min(...weights)))
        .replace("{max}", String(Math.max(...weights))),
    },
    {
      key: "finishes",
      text: f("finishes_text").replace(
        "{names}",
        inline(availableFinishes().map(({ id }) => t(`stationery.finishes.${id}`))),
      ),
    },
    { key: "name", text: f("name_text") },
  ];

  return (
    <section
      aria-labelledby="facts-title"
      className="border-y border-ink-700 bg-ink-950"
    >
      <div className="mx-auto max-w-[100rem] px-5 py-16 sm:px-8 lg:px-14 lg:py-20">
        <h2 id="facts-title" className="display-3 max-w-2xl text-ink-50">
          {f("title")}
        </h2>
        <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:mt-14 xl:grid-cols-4">
          {facts.map(({ key, text }) => (
            <div key={key} className="border-t border-metal pt-4">
              <dt className="font-semibold text-ink-50">{f(key)}</dt>
              <dd className="mt-2 leading-relaxed text-pretty text-ink-300">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
