/**
 * Un déroulé en quelques lignes numérotées, son titre à gauche.
 *
 * @param {string} props.id  identifiant du titre
 * @param {Array<{ title: string, desc: string }>} props.items
 * @param {React.ReactNode} [props.children]  sous le titre
 */
export default function Steps({ id, title, items, children }) {
  return (
    <section
      aria-labelledby={id}
      className="mx-auto grid max-w-[100rem] gap-x-16 gap-y-10 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:px-14 lg:py-28"
    >
      <div className="self-start lg:sticky lg:top-28">
        <h2 id={id} className="display-3 max-w-md text-ink-50">
          {title}
        </h2>
        {children}
      </div>
      <ol className="border-t border-ink-700">
        {items.map((step, index) => (
          <li
            key={step.title}
            data-reveal
            className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-baseline gap-x-4 border-b border-ink-700 py-6 sm:grid-cols-[5rem_minmax(0,1fr)] sm:py-8"
          >
            <span aria-hidden="true" className="numeral text-5xl text-flame sm:text-6xl">
              {index + 1}
            </span>
            <div>
              <h3 className="text-lg text-ink-50 sm:text-xl">{step.title}</h3>
              <p className="mt-1.5 max-w-xl leading-relaxed text-pretty text-ink-300">{step.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
