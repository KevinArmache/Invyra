"use client";

import { useId, useState } from "react";

import SeatStepper from "@/components/common/SeatStepper";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "@/lib/i18n/Context";
import { MAX_SEATS } from "@/lib/tickets";

/**
 * Champs d'un invité, pour l'ajouter ou le modifier : nom, contact et places
 * réservées. Lus à la soumission par FormData.
 *
 * @param {boolean} [props.emailOptional]  un invité inscrit par le lien unique
 *   a donné son téléphone, l'e-mail est facultatif
 */
export default function GuestFields({ defaults = {}, emailOptional = false, autoFocus = false }) {
  const { t } = useTranslation();
  const label = (key) => t(`portal.events.new.labels.${key}`);
  const id = useId();
  const [seats, setSeats] = useState(defaults.seats ?? 1);

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor={`${id}-name`}>{label("name")}</Label>
        <Input
          id={`${id}-name`}
          name="name"
          defaultValue={defaults.name}
          maxLength={120}
          autoFocus={autoFocus}
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-email`}>
            {label("email")}
            {emailOptional && (
              <span className="font-normal text-ink-400">{t("common.optional")}</span>
            )}
          </Label>
          <Input
            id={`${id}-email`}
            name="email"
            type="email"
            defaultValue={defaults.email ?? ""}
            maxLength={200}
            required={!emailOptional}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-phone`}>{label("phone")}</Label>
          <Input
            id={`${id}-phone`}
            name="phone"
            type="tel"
            defaultValue={defaults.phone ?? ""}
            maxLength={30}
            placeholder={t("portal.events.new.placeholders.contact_phone")}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <div>
          <p className="text-sm font-medium text-ink-100">
            {t("portal.events.details.guests.seats_label")}
          </p>
          <p className="mt-1 text-xs text-ink-400">
            {t("portal.events.details.guests.seats_hint")}
          </p>
        </div>
        <SeatStepper
          value={seats}
          max={MAX_SEATS}
          onChange={setSeats}
          label={t("portal.events.details.guests.seats_label")}
          lessLabel={t("common.fewer_seats")}
          moreLabel={t("common.more_seats")}
        />
        <input type="hidden" name="seats" value={seats} />
      </div>
    </div>
  );
}
