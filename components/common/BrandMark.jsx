import Link from "next/link";

import Lotus from "@/components/common/Lotus";

const SIZES = {
  sm: { mark: "h-5", text: "text-[1.6rem]" },
  md: { mark: "h-6", text: "text-[1.9rem]" },
  lg: { mark: "h-9", text: "text-[2.75rem]" },
};

/**
 * La marque : le lotus allumé et le nom gravé.
 *
 * @param {string}  [props.href]       lien ; sans lien, un simple bloc
 * @param {boolean} [props.showName]   affiche le nom à côté du lotus
 * @param {"sm"|"md"|"lg"} [props.size]
 */
export default function BrandMark({
  href,
  showName = true,
  size = "md",
  className = "",
  onClick,
}) {
  const { mark, text } = SIZES[size] ?? SIZES.md;
  const classes = `inline-flex items-center gap-2.5 ${className}`;

  const content = (
    <>
      <Lotus className={`${mark} w-auto shrink-0 text-flame`} />
      {showName && (
        <span className={`font-display leading-none text-ink-50 ${text}`}>Invyra</span>
      )}
    </>
  );

  if (!href) return <span className={classes}>{content}</span>;

  return (
    <Link href={href} className={classes} onClick={onClick} aria-label="Invyra">
      {content}
    </Link>
  );
}
