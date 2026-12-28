"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  KeyRound,
  Link2,
  Loader2,
  Mail,
  MessageCircle,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { createAccess, emailAccessLink, renewAccess } from "@/app/actions/admin";
import FormError from "@/components/auth/FormError";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "@/lib/i18n/Context";

/** Même ordre que dans la fenêtre : le lien d'abord, plus sûr. */
const METHODS = [
  { value: "link", icon: Link2 },
  { value: "password", icon: KeyRound },
];

/**
 * Lien WhatsApp vers la personne si son numéro porte l'indicatif du pays,
 * sinon vers le choix du contact.
 */
function whatsappHref(phone, message) {
  const number = phone?.startsWith("+") ? phone.slice(1) : "";
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/** Choix du moyen de transmettre l'accès : deux cartes, une seule active. */
function MethodChoice({ value, onChange }) {
  const { t } = useTranslation();
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm leading-none font-medium">
        {t("portal.access.method")}
      </legend>
      {METHODS.map(({ value: method, icon: Icon }) => (
        <label
          key={method}
          className="flex cursor-pointer items-start gap-3 rounded-lg border border-border px-3.5 py-3 transition-colors hover:border-gold/40 has-checked:border-gold has-checked:bg-gold/10 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
        >
          <input
            type="radio"
            name="method"
            value={method}
            checked={value === method}
            onChange={() => onChange(method)}
            className="sr-only"
          />
          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-sm text-ink-50">
              {t(`portal.access.method_${method}`)}
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-ink-400">
              {t(`portal.access.method_${method}_desc`)}
            </span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Une valeur à transmettre, sélectionnée d'un clic. */
function Secret({ id, label, value }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        readOnly
        value={value}
        onFocus={(event) => event.target.select()}
        className="font-mono text-sm"
      />
    </div>
  );
}

/**
 * L'accès créé, à transmettre. Le mot de passe ou le lien ne s'affiche
 * qu'ici : la base n'en garde qu'une empreinte.
 */
function AccessResult({ access, onDone }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [mail, setMail] = useState("idle");
  const { user, password, loginUrl, url, token } = access;
  const isLink = Boolean(url);

  const message = t(
    isLink ? "portal.access.message_link" : "portal.access.message_password",
  )
    .replace("{name}", user.name || user.email)
    .replace("{email}", user.email)
    .replace("{url}", isLink ? url : loginUrl)
    .replace("{password}", password ?? "");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(isLink ? url : message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("common.error"));
    }
  }

  async function handleEmail() {
    setMail("sending");
    try {
      const result = await emailAccessLink(token);
      if (result.error) {
        toast.error(t(`portal.access.errors.${result.error}`));
        setMail("idle");
        return;
      }
      setMail("sent");
      toast.success(t("portal.access.emailed").replace("{email}", user.email));
    } catch {
      toast.error(t("common.error"));
      setMail("idle");
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="leading-snug wrap-break-word">
          {t("portal.access.ready_title").replace("{name}", user.name || user.email)}
        </DialogTitle>
        <DialogDescription>
          {t(isLink ? "portal.access.ready_link" : "portal.access.ready_password")}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        {isLink ? (
          <Secret id="access-url" label={t("portal.access.link_label")} value={url} />
        ) : (
          <>
            <Secret id="access-email" label={t("portal.access.email")} value={user.email} />
            <Secret
              id="access-password"
              label={t("portal.access.password_label")}
              value={password}
            />
          </>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button type="button" onClick={handleCopy}>
            {copied ? <Check className="animate-pop" /> : <Copy />}
            {t(isLink ? "portal.access.copy_link" : "portal.access.copy_password")}
          </Button>
          <Button asChild variant="outline">
            <a
              href={whatsappHref(user.phone, message)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle />
              {t("portal.access.whatsapp")}
            </a>
          </Button>
          {isLink && (
            <Button
              type="button"
              variant="outline"
              onClick={handleEmail}
              disabled={mail !== "idle"}
            >
              {mail === "sending" ? (
                <Loader2 className="animate-spin" />
              ) : mail === "sent" ? (
                <Check className="text-positive" />
              ) : (
                <Mail />
              )}
              {t(mail === "sent" ? "portal.access.email_sent" : "portal.access.send_email")}
            </Button>
          )}
        </div>
        {/* Annonce la copie aux lecteurs d'écran : l'icône seule ne dit rien. */}
        <p role="status" className="sr-only">
          {copied ? t("portal.access.copied") : ""}
        </p>
      </div>

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>
          {t("portal.access.done")}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Formulaire : la personne (à la création), puis le moyen de transmettre. */
function AccessForm({ user, onAccess, onCancel }) {
  const { t } = useTranslation();
  const formRef = useRef(null);
  const [method, setMethod] = useState("link");
  const [failure, setFailure] = useState(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setFailure(null);
    setPending(true);
    const data = new FormData(event.currentTarget);

    try {
      const result = user
        ? await renewAccess(user.id, method)
        : await createAccess({
            name: data.get("name"),
            email: data.get("email"),
            phone: data.get("phone"),
            method,
          });
      if (result.error) {
        setFailure(result);
        if (result.field) formRef.current?.elements[result.field]?.focus();
        return;
      }
      onAccess(result);
    } catch {
      setFailure({ error: "unknown" });
    } finally {
      setPending(false);
    }
  }

  /** Champ relié à son erreur, annoncée par le message en tête. */
  const invalid = (field) => (failure?.field === field ? true : undefined);

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-5" noValidate>
      <DialogHeader>
        <DialogTitle className="leading-snug wrap-break-word">
          {user
            ? t("portal.access.renew_title").replace("{name}", user.name || user.email)
            : t("portal.access.new_title")}
        </DialogTitle>
        <DialogDescription>
          {t(user ? "portal.access.renew_desc" : "portal.access.new_desc")}
        </DialogDescription>
      </DialogHeader>

      <FormError message={failure ? t(`portal.access.errors.${failure.error}`) : ""} />

      {!user && (
        <>
          <div className="space-y-2">
            <Label htmlFor="access-name">{t("portal.access.name")}</Label>
            <Input
              id="access-name"
              name="name"
              autoComplete="off"
              maxLength={120}
              aria-invalid={invalid("name")}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="access-new-email">{t("portal.access.email")}</Label>
            <Input
              id="access-new-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="off"
              maxLength={200}
              aria-invalid={invalid("email")}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="access-phone">{t("portal.access.phone")}</Label>
            <Input
              id="access-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              maxLength={30}
              placeholder="+243…"
              aria-describedby="access-phone-hint"
              aria-invalid={invalid("phone")}
            />
            <p id="access-phone-hint" className="text-xs leading-relaxed text-ink-400">
              {t("portal.access.phone_hint")}
            </p>
          </div>
        </>
      )}

      <MethodChoice value={method} onChange={setMethod} />

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          {t(user ? "portal.access.renew_submit" : "portal.access.submit")}
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Fenêtre d'accès de l'administrateur : crée le compte d'un éditeur, ou
 * redonne un accès à un compte existant (mot de passe oublié, lien expiré).
 *
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {object|null} [props.user]  compte existant ; absent pour en créer un
 */
export default function AccessDialog({ open, onOpenChange, user = null }) {
  const router = useRouter();
  const [access, setAccess] = useState(null);

  function handleOpenChange(next) {
    onOpenChange(next);
    if (!next) setAccess(null);
  }

  function handleAccess(result) {
    setAccess(result);
    // La liste derrière la fenêtre montre déjà le nouveau compte.
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        // Un clic à côté ne doit pas faire perdre un mot de passe qui ne
        // s'affiche qu'une fois.
        onInteractOutside={(event) => access && event.preventDefault()}
      >
        {access ? (
          <AccessResult access={access} onDone={() => handleOpenChange(false)} />
        ) : (
          <AccessForm
            user={user}
            onAccess={handleAccess}
            onCancel={() => handleOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Bouton « Créer un accès », en tête de la page de l'équipe. */
export function NewAccessButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" onClick={() => setOpen(true)}>
        <UserPlus />
        {t("portal.access.new")}
      </Button>
      <AccessDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
