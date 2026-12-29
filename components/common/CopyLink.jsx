"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Copie un texte et le dit : `copied` reste vrai deux secondes. Si le
 * navigateur refuse, un message invite à copier à la main.
 */
export function useCopy() {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      toast.error(t("common.copy_failed"));
      return false;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
    return true;
  }

  return [copied, copy];
}

/**
 * Bouton « Copier », qui confirme sur place.
 *
 * @param {string | (() => string)} props.text  une fonction quand le texte
 *   dépend du navigateur (adresse de la page) ou se compose au clic
 */
export function CopyButton({
  text,
  label,
  icon: Icon = Copy,
  onCopied,
  variant = "outline",
  className = "",
  ...props
}) {
  const { t } = useTranslation();
  const [copied, copy] = useCopy();

  return (
    <Button
      type="button"
      variant={variant}
      className={className}
      onClick={async () => {
        if (await copy(typeof text === "function" ? text() : text)) onCopied?.();
      }}
      {...props}
    >
      {copied ? <Check className="text-positive" aria-hidden="true" /> : <Icon aria-hidden="true" />}
      <span aria-live="polite">{copied ? t("common.copied") : (label ?? t("common.copy"))}</span>
    </Button>
  );
}

/**
 * Un lien à partager : l'adresse, lisible et sélectionnable, et sa copie. Les
 * autres façons d'envoyer (WhatsApp, QR code, réinitialisation) se passent en
 * enfants, à la suite.
 */
export default function CopyLink({ url, label, children, className = "" }) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <Input
        readOnly
        value={url}
        aria-label={label}
        onFocus={(event) => event.target.select()}
        className="min-w-0 flex-[1_1_14rem] font-mono text-[0.8125rem] md:text-[0.8125rem]"
      />
      <CopyButton text={url} />
      {children}
    </div>
  );
}
