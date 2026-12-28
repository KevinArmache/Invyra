"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { activateAccess } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "@/lib/i18n/Context";
import FormError from "@/components/auth/FormError";

/**
 * Choix du mot de passe depuis un lien d'activation. La personne arrive
 * ensuite directement dans son espace.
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
    setError("");

    const formData = new FormData(event.currentTarget);
    const password = formData.get("password");

    // La longueur est revérifiée par le serveur : ce contrôle évite
    // seulement un aller-retour.
    if (password.length < minLength) {
      setError(t("activate.errors.length"));
      return;
    }
    if (password !== formData.get("confirmPassword")) {
      setError(t("activate.errors.mismatch"));
      return;
    }

    setIsPending(true);
    try {
      const result = await activateAccess(token, password);
      if (result.error) {
        setError(t(`activate.errors.${result.error}`));
        setIsPending(false);
        return;
      }
      // Mot de passe enregistré, mais connexion refusée : on se connecte à la
      // main, et rien n'est à relire puisque la session n'a pas changé.
      if (!result.signedIn) {
        router.push("/login");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(t("activate.errors.unknown"));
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
          autoComplete="username"
          value={email}
          readOnly
          className="text-ink-300"
        />
      </div>

      <div className="animate-rise space-y-2" style={{ "--rise-delay": "300ms" }}>
        <Label htmlFor="password">{t("activate.password")}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={minLength}
          aria-describedby="password-hint"
          required
        />
        <p id="password-hint" className="text-xs text-ink-400">
          {t("activate.password_hint")}
        </p>
      </div>

      <div className="animate-rise space-y-2" style={{ "--rise-delay": "380ms" }}>
        <Label htmlFor="confirm-password">{t("activate.confirm")}</Label>
        <Input
          id="confirm-password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
        />
      </div>

      <div className="animate-rise" style={{ "--rise-delay": "460ms" }}>
        <Button type="submit" size="lg" className="h-11 w-full" disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isPending ? t("activate.submitting") : t("activate.submit")}
        </Button>
      </div>
    </form>
  );
}
