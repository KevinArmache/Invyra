"use client";

import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { changePassword } from "@/app/actions/auth";
import FormError from "@/components/auth/FormError";
import PasswordInput from "@/components/auth/PasswordInput";
import Field from "@/components/common/Field";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/Context";
import { refusalText } from "@/lib/refusal";

const MIN_LENGTH = 8;

/**
 * Changement de mot de passe. Le nouveau se relit avec l'œil du champ : il ne
 * se tape donc qu'une fois.
 */
export default function PasswordForm() {
  const { t } = useTranslation();
  const s = (key) => t(`settings.${key}`);
  const formRef = useRef(null);
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    setIsPending(true);
    try {
      const result = await changePassword(data.get("currentPassword"), data.get("newPassword"));
      if (result.error) {
        setError(refusalText(result, t));
      } else {
        toast.success(s("password_success"));
        // Les champs ne gardent pas les mots de passe après coup.
        formRef.current?.reset();
      }
    } catch {
      setError(t("common.error"));
    }
    setIsPending(false);
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="grid gap-6">
      <FormError message={error} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label={s("current_password")} htmlFor="current-password">
          <PasswordInput
            id="current-password"
            name="currentPassword"
            autoComplete="current-password"
            required
          />
        </Field>
        <Field label={s("new_password")} htmlFor="new-password" hint={t("common.password_hint")}>
          <PasswordInput
            id="new-password"
            name="newPassword"
            autoComplete="new-password"
            minLength={MIN_LENGTH}
            aria-describedby="new-password-hint"
            required
          />
        </Field>
      </div>
      <div>
        <Button type="submit" variant="outline" disabled={isPending}>
          {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {s("change_password")}
        </Button>
      </div>
    </form>
  );
}
