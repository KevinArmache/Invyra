"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { login } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "@/lib/i18n/Context";
import FormError from "@/components/auth/FormError";

export default function LoginForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsPending(true);

    const formData = new FormData(event.currentTarget);

    try {
      const result = await login(formData.get("email"), formData.get("password"));
      if (result.error) {
        setError(t(result.error === "suspended" ? "login.error_suspended" : "login.error_generic"));
        setIsPending(false);
        return;
      }
      // Le filtre d'entrée range la destination d'origine dans `redirect` :
      // on y revient plutôt que de toujours retomber sur le tableau de bord.
      const target = searchParams.get("redirect");
      router.push(target?.startsWith("/") ? target : "/dashboard");
      router.refresh();
    } catch {
      // Panne du serveur ou du réseau : ce n'est pas un mauvais mot de passe.
      setError(t("common.error"));
      setIsPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <FormError message={error} />

      <div className="animate-rise space-y-2" style={{ "--rise-delay": "220ms" }}>
        <Label htmlFor="email">{t("login.email")}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="vous@exemple.com"
          required
        />
      </div>

      <div className="animate-rise space-y-2" style={{ "--rise-delay": "300ms" }}>
        <Label htmlFor="password">{t("login.password")}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder={t("login.password_placeholder")}
          required
        />
      </div>

      <div className="animate-rise" style={{ "--rise-delay": "380ms" }}>
        <Button type="submit" size="lg" className="h-11 w-full" disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isPending ? t("login.submitting") : t("login.submit")}
        </Button>
      </div>

      {/* Les comptes sont créés par l'administrateur (components/admin/
          AccessDialog) : c'est lui aussi qui redonne un accès perdu. */}
      <p
        className="animate-fade-in pt-2 text-center text-sm leading-relaxed text-balance text-ink-400"
        style={{ "--rise-delay": "480ms" }}
      >
        {t("login.help")}
      </p>
    </form>
  );
}
