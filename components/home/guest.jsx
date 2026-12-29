"use client";

import { useSyncExternalStore } from "react";

import { stage, watchName, writeName } from "@/components/home/stage/store";
import { useEarlyTyping } from "@/hooks/useEarlyTyping";
import { GUEST_MAX, guestName } from "@/lib/home/story";

const typed = () => stage.name;
const nothing = () => "";
const write = (event) => writeName(event.target.value);

/** Prénom du récit : celui que le visiteur a écrit, sinon Sophie. */
export function useGuestName() {
  return guestName(useSyncExternalStore(watchName, typed, nothing));
}

/** Un texte où `{name}` devient le prénom du récit. */
export function NamedText({ text }) {
  return text.replaceAll("{name}", useGuestName());
}

/** « À qui l'adressez-vous ? » : le prénom s'écrit sur l'enveloppe à mesure. */
export function GuestNameField({ label, placeholder }) {
  const value = useSyncExternalStore(watchName, typed, nothing);
  const field = useEarlyTyping({ value, onChange: write });
  return (
    <div>
      <label htmlFor="guest-name" className="text-sm font-medium text-ink-100">
        {label}
      </label>
      <input
        ref={field}
        id="guest-name"
        type="text"
        value={value}
        maxLength={GUEST_MAX}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        enterKeyHint="done"
        onChange={write}
        className="script mt-1 block h-14 w-full border-b border-metal bg-transparent text-4xl text-ink-50 transition-colors outline-none placeholder:text-ink-300/60 hover:border-flame focus:border-flame focus-visible:shadow-[0_1px_0_0_var(--flame)]"
      />
    </div>
  );
}
