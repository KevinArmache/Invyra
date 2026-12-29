import Lotus from "@/components/common/Lotus";

/**
 * Le billet à montrer à l'entrée : le nom, le code à scanner et le nombre de
 * personnes. Sur sa page, et à la fin de la réponse (RsvpDetailsSheet).
 *
 * @param {string} props.code  code lisible (« 7K3M-Q9PX-2HTA »)
 * @param {string} props.svg   le même en QR code, produit par lib/qr.js à
 *   partir d'un code [0-9A-Z]
 * @param {string} props.name
 * @param {number} props.people
 */
export default function TicketStub({ code, svg, name, people, t, className = "", children }) {
  const k = (key) => t(`invite.ticket.${key}`);
  return (
    <div
      className={`paper plate-lg filet flex flex-col items-center px-6 pt-5 pb-6 text-center ${className}`}
    >
      <p className="flex items-center gap-2 text-[0.8125rem] font-medium text-ink-300">
        <Lotus className="h-3.5 text-metal" />
        {k("title")}
      </p>
      {/* Un nom long s'écrit plus petit, puis passe à la ligne. */}
      <p
        className="script mt-1.5 max-w-full px-1 leading-[1.15] text-balance wrap-break-word text-ink-50"
        style={{ fontSize: `clamp(1.75rem, ${34 / Math.max(1, name.length)}rem, 2.6rem)` }}
      >
        {name}
      </p>
      <div
        role="img"
        aria-label={k("qr_alt")}
        className="mt-2.5 w-full max-w-60 bg-white p-1.5 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <p className="mt-3 font-mono text-[0.9375rem] tracking-[0.14em] text-ink-50">{code}</p>
      <p className="mt-1 text-sm text-ink-300">
        {people > 1 ? k("pass_other").replace("{count}", String(people)) : k("pass_one")}
      </p>
      {children}
    </div>
  );
}
