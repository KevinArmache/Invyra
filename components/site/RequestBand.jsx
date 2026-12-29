import Lotus from "@/components/common/Lotus";
import { Button } from "@/components/ui/button";

/**
 * Le carton d'ivoire en bas des pages publiques : la suite, en un geste.
 *
 * @param {React.ReactNode} props.children  le lien
 */
export default function RequestBand({ id, title, text, children }) {
  return (
    <section
      aria-labelledby={id}
      className="mx-auto max-w-[100rem] px-5 pb-20 sm:px-8 lg:px-14 lg:pb-28"
    >
      <div
        data-reveal
        className="paper plate-lg filet flex flex-wrap items-center justify-between gap-x-12 gap-y-8 px-7 py-10 sm:px-12 sm:py-14"
      >
        <div className="max-w-2xl">
          <Lotus className="h-8 text-metal" />
          <h2 id={id} className="display-3 mt-5 text-ink-50">
            {title}
          </h2>
          <p className="mt-3 max-w-xl leading-relaxed text-pretty text-ink-300">{text}</p>
        </div>
        <Button asChild size="lg" className="max-sm:w-full">
          {children}
        </Button>
      </div>
    </section>
  );
}
