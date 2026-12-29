"use client";

import { useState } from "react";
import { Check, Loader2, Mail, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { emailAccessLink } from "@/app/actions/admin";
import CopyLink, { CopyButton } from "@/components/common/CopyLink";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";
import { whatsappNumber } from "@/lib/phone";
import { whatsappShareUrl } from "@/lib/share";

/**
 * L'accès créé, à transmettre. Le mot de passe ou le lien ne s'affiche
 * qu'ici : la base n'en garde qu'une empreinte.
 *
 * @param {{ user: object, url?: string, token?: string, password?: string, loginUrl?: string }} props.access
 *   voir createAccess
 */
export default function AccessResult({ access, onDone }) {
  const { t } = useTranslation();
  const a = (key) => t(`portal.access.${key}`);
  const act = useAction();
  const [mail, setMail] = useState("idle"); // "idle" | "sending" | "sent"
  const { user, password, loginUrl, url, token } = access;
  const name = user.name || user.email;

  const message = a(url ? "message_link" : "message_password")
    .replace("{name}", name)
    .replace("{email}", user.email)
    .replace("{url}", url ?? loginUrl)
    .replace("{password}", password ?? "");

  async function handleEmail() {
    setMail("sending");
    const sent = await act(() => emailAccessLink(token));
    setMail(sent ? "sent" : "idle");
    if (sent) toast.success(a("emailed").replace("{email}", user.email));
  }

  return (
    <div className="grid gap-6">
      <DialogHeader>
        <DialogTitle className="wrap-break-word">
          {a("ready_title").replace("{name}", name)}
        </DialogTitle>
        <DialogDescription>{a(url ? "ready_link" : "ready_password")}</DialogDescription>
      </DialogHeader>

      {url ? (
        <CopyLink url={url} label={a("link_label")} />
      ) : (
        <dl className="divide-y divide-ink-700 rounded-md border border-ink-600 text-sm">
          {[
            [a("email"), user.email],
            [a("password_label"), password],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3">
              <dt className="w-28 shrink-0 text-ink-400">{label}</dt>
              <dd className="min-w-0 font-mono break-all text-ink-50 select-all">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex flex-wrap gap-2.5">
        <Button asChild>
          <a
            href={whatsappShareUrl(message, whatsappNumber(user.phone))}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle aria-hidden="true" />
            {a("whatsapp")}
          </a>
        </Button>
        {url ? (
          <Button variant="outline" onClick={handleEmail} disabled={mail !== "idle"}>
            {mail === "sending" ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : mail === "sent" ? (
              <Check className="text-positive" aria-hidden="true" />
            ) : (
              <Mail aria-hidden="true" />
            )}
            {a(mail === "sent" ? "email_sent" : "send_email")}
          </Button>
        ) : (
          <CopyButton text={message} label={a("copy_password")} />
        )}
      </div>

      <DialogFooter>
        <Button variant="ghost" onClick={onDone}>
          {a("done")}
        </Button>
      </DialogFooter>
    </div>
  );
}
