import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

import Lotus from "@/components/common/Lotus";

/**
 * Primitives partagées par les pages de l'espace connecté.
 *
 * Sans état et sans "use client" : chaque page reste un Server Component. Tout
 * est visible dès le premier rendu, rien n'attend une animation.
 */

/** Retour à la page parente, au-dessus d'un titre. */
export function BackLink({ href, children }) {
  return (
    <Link
      href={href}
      className="mb-4 inline-flex items-center gap-2 text-sm text-ink-400 transition-colors hover:text-flame"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {children}
    </Link>
  );
}

/** En-tête de page : le titre gravé, une phrase, l'action principale. */
export function PageHeader({ title, subtitle, action, back }) {
  return (
    <header className="mb-9 lg:mb-11">
      {back}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="display-3 text-ink-50">{title}</h1>
          {subtitle && (
            <p className="mt-3 max-w-2xl leading-relaxed text-pretty text-ink-300">{subtitle}</p>
          )}
        </div>
        {action && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{action}</div>}
      </div>
    </header>
  );
}

/** Une rangée de chiffres, séparés par des filets. */
export function StatGrid({ children, className = "" }) {
  return (
    <dl
      className={`grid grid-cols-2 border-y border-ink-700 md:grid-cols-4 [&>*]:border-ink-700 [&>*:nth-child(even)]:border-l md:[&>*:not(:first-child)]:border-l max-md:[&>*:nth-child(n+3)]:border-t ${className}`}
    >
      {children}
    </dl>
  );
}

/**
 * Un chiffre gravé et ce qu'il compte.
 *
 * @param {string} [props.suffix]  collé au nombre (« % »)
 * @param {string} [props.hint]    précision sous le libellé
 */
export function StatCard({ label, value, suffix = "", hint }) {
  return (
    <div className="flex flex-col-reverse justify-end px-4 py-5 first:pl-0 max-md:odd:pl-0 sm:px-6 sm:py-6">
      <dt className="mt-3 text-sm leading-snug text-ink-300">
        {label}
        {hint && <span className="mt-0.5 block text-xs text-ink-400">{hint}</span>}
      </dt>
      <dd className="numeral text-5xl text-ink-50 sm:text-6xl">
        {value}
        {suffix && <span className="text-[0.6em] text-ink-300">{suffix}</span>}
      </dd>
    </div>
  );
}

/** État vide : un lotus éteint, ce qui manque, et le geste qui y remédie. */
export function EmptyState({ title, description, action, icon: Icon }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      {Icon ? (
        <Icon className="mb-6 size-8 text-ink-500" strokeWidth={1.25} aria-hidden="true" />
      ) : (
        <Lotus className="mb-6 w-16 text-ink-700" />
      )}
      <h2 className="display-4 text-ink-50">{title}</h2>
      {description && (
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-pretty text-ink-300">
          {description}
        </p>
      )}
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}

/** Un plan de travail : un titre, une action facultative, un contenu. */
export function Panel({ title, description, action, children, className = "", id }) {
  return (
    <section id={id} className={`surface ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-ink-700 px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-[1_1_12rem]">
            {title && <h2 className="text-base text-ink-50">{title}</h2>}
            {description && (
              <p className="mt-1 text-sm leading-relaxed text-ink-400">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Allumé, en attente, fermé : la forme du repère change avec sa couleur. */
const LIT = "bg-flame shadow-[0_0_0_3px_color-mix(in_oklab,var(--flame)_22%,transparent)]";
const WAITING = "border border-flame";
const CLOSED = "border border-ink-500";

const STATUS_MARKS = {
  active: LIT,
  confirmed: LIT,
  completed: LIT,
  sent: LIT,
  pending: WAITING,
  in_progress: WAITING,
  sending: WAITING,
  maybe: WAITING,
  declined: CLOSED,
  draft: CLOSED,
  archived: "bg-ink-600",
};

/**
 * État d'un événement, d'un invité ou d'un modèle : un repère et son nom.
 * Passez toujours `label` traduit, la clé brute n'est qu'un repli.
 */
export function StatusBadge({ status, label, className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-2.5 text-[0.8125rem] whitespace-nowrap text-ink-100 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`ml-[3px] size-2 shrink-0 rounded-full ${STATUS_MARKS[status] ?? CLOSED}`}
      />
      {label ?? status}
    </span>
  );
}

/** Lien « voir la suite ». */
export function MoreLink({ href, children }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-1.5 text-sm font-medium text-ink-300 transition-colors hover:text-flame"
    >
      {children}
      <ArrowRight
        className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}
