"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { activateAccess } from "@/app/actions/auth";
import FormError from "@/components/auth/FormError";
import PasswordInput from "@/components/auth/PasswordInput";
import Field from "@/components/common/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/lib/i18n/Context";
import { refusalText } from "@/lib/refusal";

/**
 * Choix du mot de passe depuis un lien d'activation, relisible avec l'œil du
 * champ. La personne arrive ensuite directement dans son espace.
 *
 * @param {string} props.token
 * @param {string} props.email       affiché, et retenu par le navigateur avec
 *   le mot de passe : c'est l'identifiant de connexion
 * @param {number} props.minLength   longueur minimale du mot de passe
 */
export default function ActivateForm({ token, email, minLength }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const password = new FormData(event.currentTarget).get("password");
    setError("");
    setIsPending(true);
    try {
      const result = await activateAccess(token, password);
      if (!result.error) {
        // Mot de passe enregistré mais connexion refusée : on se connecte à
        // la main.
        router.push(result.signedIn ? "/dashboard" : "/login");
        if (result.signedIn) router.refresh();
        return;
      }
      setError(refusalText(result, t));
    } catch {
      setError(t("common.error"));
    }
    setIsPending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6" noValidate>
      <FormError message={error} />
      <Field label={t("login.email")} htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          value={email}
          readOnly
          className="text-ink-300"
        />
      </Field>
      <Field
        label={t("activate.password")}
        htmlFor="password"
        hint={t("common.password_hint")}
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          minLength={minLength}
          aria-describedby="password-hint"
          required
        />
      </Field>
      <Button type="submit" size="lg" className="mt-1 w-full" disabled={isPending}>
        {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {t("activate.submit")}
      </Button>
    </form>
  );
}
