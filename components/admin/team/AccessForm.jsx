"use client";

import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";

import { createAccess, renewAccess } from "@/app/actions/admin";
import FormError from "@/components/auth/FormError";
import Field from "@/components/common/Field";
import RadioList from "@/components/common/RadioList";
import { Button } from "@/components/ui/button";
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/lib/i18n/Context";
import { refusalText } from "@/lib/refusal";

/** Le lien d'abord : la personne choisit elle-même son mot de passe. */
const METHODS = ["link", "password"];

/**
 * La personne, à la création, puis le moyen de lui transmettre son accès.
 *
 * @param {object|null} props.user  compte existant, ou null pour en créer un
 * @param {(access: object) => void} props.onAccess
 */
export default function AccessForm({ user, onAccess, onCancel }) {
  const { t } = useTranslation();
  const a = (key) => t(`portal.access.${key}`);
  const formRef = useRef(null);
  const [method, setMethod] = useState("link");
  const [refusal, setRefusal] = useState(null);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const { name, email, phone } = Object.fromEntries(new FormData(event.currentTarget));
    setRefusal(null);
    setIsPending(true);
    try {
      const result = await (user
        ? renewAccess(user.id, method)
        : createAccess({ name, email, phone, method }));
      if (!result.error) {
        onAccess(result);
        return;
      }
      setRefusal(result);
      if (result.field) formRef.current?.elements[result.field]?.focus();
    } catch {
      setRefusal({ error: "unknown" });
    }
    setIsPending(false);
  }

  /** Propriétés d'un champ, relié à son refus. */
  const field = (name) => ({
    id: `access-${name}`,
    name,
    autoComplete: "off",
    "aria-invalid": refusal?.field === name || undefined,
  });

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="grid gap-6" noValidate>
      <DialogHeader>
        <DialogTitle className="wrap-break-word">
          {user
            ? a("renew_title").replace("{name}", user.name || user.email)
            : a("new_title")}
        </DialogTitle>
        <DialogDescription>{a(user ? "renew_desc" : "new_desc")}</DialogDescription>
      </DialogHeader>

      <FormError message={refusal && refusalText(refusal, t)} />

      {!user && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={a("name")} htmlFor="access-name" className="sm:col-span-2">
            <Input {...field("name")} maxLength={120} required />
          </Field>
          <Field label={a("email")} htmlFor="access-email">
            <Input {...field("email")} type="email" inputMode="email" maxLength={200} required />
          </Field>
          <Field label={a("phone")} htmlFor="access-phone">
            <Input
              {...field("phone")}
              type="tel"
              inputMode="tel"
              maxLength={30}
              placeholder="+243 81 234 5678"
            />
          </Field>
        </div>
      )}

      <RadioList
        legend={a("method")}
        value={method}
        onChange={setMethod}
        options={METHODS.map((value) => ({
          value,
          label: a(`method_${value}`),
          description: a(`method_${value}_desc`),
        }))}
      />

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isPending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {a(user ? "renew_submit" : "submit")}
        </Button>
      </DialogFooter>
    </form>
  );
}
