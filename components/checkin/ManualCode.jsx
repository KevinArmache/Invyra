"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Code tapé à la main, quand l'écran de l'invité ne se scanne pas.
 *
 * @param {(code: string) => Promise<boolean>} props.onSubmit  faux après un
 *   échec : le code reste dans le champ, prêt à repartir
 */
export default function ManualCode({ busy, onSubmit }) {
  const { t } = useTranslation();
  const [code, setCode] = useState("");

  return (
    <form
      className="mt-5"
      onSubmit={async (event) => {
        event.preventDefault();
        if (await onSubmit(code)) setCode("");
      }}
    >
      <label htmlFor="checkin-code" className="text-sm font-medium text-ink-100">
        {t("checkin.manual_label")}
      </label>
      <div className="mt-2 flex gap-2.5">
        <Input
          id="checkin-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="7K3M-Q9PX-2HTA"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          className="h-12 font-mono tracking-widest uppercase md:h-12 md:text-base"
        />
        <Button type="submit" variant="outline" className="h-12" disabled={busy || !code.trim()}>
          {t("checkin.manual_submit")}
        </Button>
      </div>
    </form>
  );
}
