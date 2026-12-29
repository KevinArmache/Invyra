import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Retour à la liste d'où vient cette page. */
export default function BackLink({ href, children, className = "" }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 py-1 text-sm font-medium text-ink-300 transition-colors hover:text-flame ${className}`}
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {children}
    </Link>
  );
}
