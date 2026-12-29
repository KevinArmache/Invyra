"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { updateProfile } from "@/app/actions/auth";
import Field from "@/components/common/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";

export default function ProfileForm({ user }) {
  const { t } = useTranslation();
  const s = (key) => t(`settings.${key}`);
  const router = useRouter();
  const act = useAction();
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setIsPending(true);
    if (await act(() => updateProfile(data))) {
      toast.success(s("profile_success"));
      // Le nom est repris dans le menu : il suit.
      router.refresh();
    }
    setIsPending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label={s("name")} htmlFor="settings-name">
          <Input
            id="settings-name"
            name="name"
            defaultValue={user.name ?? ""}
            autoComplete="name"
            maxLength={120}
            required
          />
        </Field>
        <Field label={s("email")} htmlFor="settings-email" hint={s("email_desc")}>
          <Input
            id="settings-email"
            type="email"
            value={user.email}
            aria-describedby="settings-email-hint"
            readOnly
            className="text-ink-300"
          />
        </Field>
        <Field label={s("company")} htmlFor="settings-company">
          <Input
            id="settings-company"
            name="company"
            defaultValue={user.company ?? ""}
            autoComplete="organization"
            maxLength={120}
          />
        </Field>
        <Field label={s("phone")} htmlFor="settings-phone" hint={s("phone_hint")}>
          <Input
            id="settings-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            defaultValue={user.phone ?? ""}
            placeholder={s("phone_placeholder")}
            autoComplete="tel"
            maxLength={30}
            aria-describedby="settings-phone-hint"
          />
        </Field>
      </div>
      <div>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {s("save")}
        </Button>
      </div>
    </form>
  );
}
