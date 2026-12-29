"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { addGuest } from "@/app/actions/guest";
import Choices from "@/components/common/Choices";
import CsvImport from "@/components/events/detail/guests/CsvImport";
import GuestFields from "@/components/events/detail/guests/GuestFields";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";

/** Ajoute des invités à la liste : un par un, ou depuis un tableur. */
export default function AddGuests({ eventId }) {
  const { t } = useTranslation();
  const g = (key) => t(`portal.events.details.guests.${key}`);
  const router = useRouter();
  const act = useAction();
  const [mode, setMode] = useState("one");
  const [isAdding, setIsAdding] = useState(false);
  // Un numéro par invité ajouté : les champs repartent vides, le curseur
  // revient sur le nom, et la personne suivante se saisit aussitôt.
  const [round, setRound] = useState(0);

  async function handleAdd(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setIsAdding(true);
    const guest = await act(() => addGuest(eventId, data));
    setIsAdding(false);
    if (!guest) return;
    toast.success(g("added").replace("{name}", guest.name));
    setRound((value) => value + 1);
    router.refresh();
  }

  return (
    <div className="grid gap-6">
      <Choices
        label={g("add_mode")}
        value={mode}
        onChange={setMode}
        options={[
          { value: "one", label: g("add_one") },
          { value: "file", label: g("add_file") },
        ]}
      />
      {mode === "one" ? (
        <form onSubmit={handleAdd} className="grid gap-6">
          <GuestFields key={round} autoFocus={round > 0} />
          <Button type="submit" disabled={isAdding} className="justify-self-start">
            {isAdding ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus aria-hidden="true" />
            )}
            {t("portal.events.new.buttons.add")}
          </Button>
        </form>
      ) : (
        <CsvImport eventId={eventId} />
      )}
    </div>
  );
}
