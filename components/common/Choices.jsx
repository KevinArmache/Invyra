"use client";

import Link from "next/link";

import { moveWithArrows } from "@/lib/arrow-keys";
import { showChosen } from "@/lib/show-chosen";

/** Apparence d'un choix, retenu ou non. */
function choiceClasses(active) {
  return `inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-md border px-3.5 text-[0.8125rem] font-medium whitespace-nowrap transition-colors duration-150 ${
    active
      ? "border-flame bg-flame/10 text-ink-50"
      : "border-ink-600 text-ink-300 hover:border-ink-400 hover:text-ink-50"
  }`;
}

function Label({ option }) {
  return (
    <>
      {option.mark}
      {option.label}
      {option.count != null && (
        <span data-numeric className="font-normal text-ink-400">
          {option.count}
        </span>
      )}
    </>
  );
}

/**
 * Un choix parmi quelques-uns : filtre d'une liste, type d'événement… Quand
 * les options portent une adresse (`href`), ce sont des liens : le filtre vit
 * dans l'adresse, se partage et survit au retour arrière. Sinon, c'est un
 * groupe de boutons radio.
 *
 * Sur téléphone, la rangée défile (`scroll`) ou passe à la ligne. Elle défile
 * jusqu'aux bords de son cadre, dont `--gutter` donne la marge (1rem sinon).
 *
 * @param {Array<{ value: string, label: string, count?: React.ReactNode, mark?: React.ReactNode, href?: string }>} props.options
 *   `mark` se place avant le nom, `count` après
 */
export default function Choices({
  label,
  options,
  value,
  onChange,
  scroll = false,
  className = "",
}) {
  const layout = `flex gap-2 ${
    scroll
      ? "no-scrollbar -mx-(--gutter,1rem) overflow-x-auto px-(--gutter,1rem) sm:mx-0 sm:flex-wrap sm:px-0"
      : "flex-wrap"
  } ${className}`;

  if (options[0]?.href) {
    return (
      <nav ref={showChosen} aria-label={label} className={layout}>
        {options.map((option) => (
          <Link
            key={option.value}
            href={option.href}
            scroll={false}
            aria-current={option.value === value ? "true" : undefined}
            className={choiceClasses(option.value === value)}
          >
            <Label option={option} />
          </Link>
        ))}
      </nav>
    );
  }

  const chosen = options.some((option) => option.value === value) ? value : options[0]?.value;

  return (
    <div
      ref={showChosen}
      role="radiogroup"
      aria-label={label}
      onKeyDown={moveWithArrows}
      className={layout}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          tabIndex={option.value === chosen ? 0 : -1}
          onClick={() => onChange(option.value)}
          className={choiceClasses(option.value === value)}
        >
          <Label option={option} />
        </button>
      ))}
    </div>
  );
}
