import BrandMark from "@/components/common/BrandMark";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import WrittenName from "@/components/site/WrittenName";

/**
 * Cadre des pages de connexion et d'activation d'un accès : le formulaire, et
 * l'enveloppe sur sa table. Sur téléphone, la photo devient un bandeau
 * au-dessus du titre ; elle s'efface sur un écran trop bas, pour laisser les
 * champs en vue.
 *
 * @param {string} [props.guest]  prénom écrit sur l'enveloppe
 */
export default function AuthShell({ title, subtitle, guest, children }) {
  return (
    <div className="relative grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:grid-rows-1">
      <div className="absolute inset-x-0 top-0 z-10 flex h-16 items-center justify-between px-5 sm:px-8 lg:px-14">
        <BrandMark href="/" size="sm" />
        <LanguageSwitcher className="-mr-2" />
      </div>

      <div className="relative h-56 overflow-clip max-lg:[mask-image:linear-gradient(black_60%,transparent)] md:h-96 lg:order-last lg:h-auto lg:[mask-image:linear-gradient(to_right,transparent,black_16%)] [@media(max-height:719px)]:max-lg:h-16">
        {/* Le cadre garde les proportions de la photo : le prénom reste à sa
            place, quelle que soit la largeur du panneau. */}
        <div className="absolute inset-y-0 right-0 aspect-16/10 min-w-full [@media(max-height:719px)]:max-lg:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- déjà à la bonne taille, 19 Ko */}
          <img
            src="/home/envelope-wide.webp"
            alt=""
            decoding="async"
            fetchPriority="high"
            className="size-full object-cover"
          />
          {guest && <WrittenName name={guest} />}
        </div>
      </div>

      <main id="main" className="flex px-5 pb-12 sm:px-8 lg:items-center lg:px-14 lg:pt-20">
        <div className="mx-auto w-full max-w-sm lg:mx-0">
          <h1 className="display-3 text-ink-50">{title}</h1>
          <p className="mt-4 leading-relaxed text-pretty text-ink-300">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
