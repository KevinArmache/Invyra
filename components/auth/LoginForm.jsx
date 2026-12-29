"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { login } from "@/app/actions/auth";
import FormError from "@/components/auth/FormError";
import PasswordInput from "@/components/auth/PasswordInput";
import Field from "@/components/common/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Où aller après la connexion : la page demandée (rangée dans `redirect` par
 * le filtre d'entrée, proxy.js), si elle est bien sur ce site. « //exemple.com »
 * et « /\exemple.com » sont des adresses d'un autre site pour le navigateur.
 */
function safeTarget(target) {
  return target && /^\/(?![/\\])/.test(target) ? target : "/dashboard";
}

export default function LoginForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setIsPending(true);
    try {
      const result = await login(email, password);
      if (!result.error) {
        router.push(safeTarget(searchParams.get("redirect")));
        router.refresh();
        return;
      }
      setError(t(result.error === "suspended" ? "login.error_suspended" : "login.error_generic"));
    } catch {
      // Panne du serveur ou du réseau : ce n'est pas un mauvais mot de passe.
      setError(t("common.error"));
    }
    setIsPending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6" noValidate>
      <FormError message={error} />
      <Field label={t("login.email")} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="username" required />
      </Field>
      <Field label={t("login.password")} htmlFor="password">
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>
      <Button type="submit" size="lg" className="mt-1 w-full" disabled={isPending}>
        {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {t("login.submit")}
      </Button>
      {/* Les comptes sont créés par l'administrateur (components/admin/team) :
          c'est lui aussi qui redonne un accès perdu. */}
      <p className="text-sm leading-relaxed text-pretty text-ink-400">{t("login.help")}</p>
    </form>
  );
}
