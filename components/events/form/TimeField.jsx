"use client";

import { useId, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { exactClock } from "@/lib/invitation/dates";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * L'heure affichée sur l'invitation : une heure exacte, ou un texte quand elle
 * se dit autrement (« dès 18 h »). Une seule valeur part dans le champ `time`.
 *
 * Un texte déjà enregistré qui vaut la même heure (« 19 h ») est conservé tel
 * quel : ouvrir puis enregistrer ne change pas ce que les invités lisent.
 */
export default function TimeField({ defaultValue = "" }) {
  const { t } = useTranslation();
  const f = (key) => t(`portal.events.form.${key}`);
  const id = useId();
  const saved = exactClock(defaultValue);
  const [written, setWritten] = useState(Boolean(defaultValue) && !saved);
  const [clock, setClock] = useState(saved ?? "");
  const [text, setText] = useState(defaultValue ?? "");

  const value = written ? text.trim() : clock && clock === saved ? defaultValue : clock;

  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id}>{f("time")}</Label>
      <input type="hidden" name="time" value={value} />
      {written ? (
        <Input
          id={id}
          value={text}
          maxLength={60}
          onChange={(event) => setText(event.target.value)}
          placeholder={f("time_placeholder")}
          aria-describedby={`${id}-hint`}
        />
      ) : (
        <Input
          id={id}
          type="time"
          value={clock}
          onChange={(event) => setClock(event.target.value)}
        />
      )}
      {written && (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-ink-400">
          {f("time_hint")}
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          if (!written) setText(clock);
          setWritten(!written);
        }}
        className="link cursor-pointer justify-self-start text-xs"
      >
        {f(written ? "time_clock" : "time_written")}
      </button>
    </div>
  );
}
