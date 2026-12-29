"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";

import Field from "@/components/common/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { hasCoords } from "@/lib/itinerary";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Une étape de la journée : son nom, son heure, son lieu. Le numéro est celui
 * de son repère sur la carte ; il s'allume quand l'étape est active.
 */
export default function StopFields({
  id,
  stop,
  number,
  isActive,
  isFirst,
  isLast,
  onActivate,
  onChange,
  onMove,
  onRemove,
  onPin,
}) {
  const { t } = useTranslation();
  const k = (key) => t(`portal.events.itinerary.${key}`);
  const field = (name) => ({
    id: `${id}-${name}`,
    value: stop[name],
    onChange: (event) => onChange({ [name]: event.target.value }),
  });

  return (
    <li
      onFocusCapture={onActivate}
      onPointerDown={onActivate}
      aria-current={isActive ? "step" : undefined}
      className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 pb-9 last:pb-0"
    >
      {!isLast && (
        <span aria-hidden="true" className="absolute top-9 bottom-1 left-4 w-px bg-ink-700" />
      )}
      <span
        data-numeric
        aria-hidden="true"
        className={`flex size-8 items-center justify-center rounded-full border text-sm font-semibold transition-colors ${
          isActive ? "border-flame bg-flame text-ink-900" : "border-ink-500 text-ink-300"
        }`}
      >
        {number}
      </span>

      <div className="grid min-w-0 gap-4">
        <div className="flex min-h-8 items-center justify-between gap-3">
          <p className="font-medium text-ink-50">
            {stop.title || k("stop_number").replace("{n}", String(number))}
          </p>
          <span className="flex shrink-0">
            {[
              { key: "move_up", icon: ArrowUp, onClick: () => onMove(-1), disabled: isFirst },
              { key: "move_down", icon: ArrowDown, onClick: () => onMove(1), disabled: isLast },
              { key: "remove_stop", icon: Trash2, onClick: onRemove, danger: true },
            ].map(({ key, icon: Icon, onClick, disabled, danger }) => (
              <Button
                key={key}
                type="button"
                variant="ghost"
                size="icon-sm"
                className={danger ? "hover:text-destructive" : ""}
                onClick={onClick}
                disabled={disabled}
                aria-label={k(key)}
                title={k(key)}
              >
                <Icon aria-hidden="true" />
              </Button>
            ))}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8.5rem]">
          <Field label={k("stop_title")} htmlFor={`${id}-title`}>
            <Input {...field("title")} maxLength={60} placeholder={k("stop_title_placeholder")} />
          </Field>
          <Field label={k("stop_time")} htmlFor={`${id}-time`}>
            <Input {...field("time")} type="time" />
          </Field>
          <Field label={k("stop_place")} htmlFor={`${id}-place`} className="sm:col-span-2">
            <Input {...field("place")} maxLength={150} placeholder={k("stop_place_placeholder")} />
          </Field>
          <Field label={k("stop_address")} htmlFor={`${id}-address`} className="sm:col-span-2">
            <Input
              {...field("address")}
              maxLength={300}
              placeholder={k("stop_address_placeholder")}
            />
          </Field>
        </div>

        <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-sm text-ink-400">
          {k(hasCoords(stop) ? "pin_set" : "pin_missing")}
          <button
            type="button"
            onClick={() => (hasCoords(stop) ? onChange({ lat: null, lng: null }) : onPin())}
            className="link cursor-pointer"
          >
            {k(hasCoords(stop) ? "clear_pin" : "pin_on_map")}
          </button>
        </p>
      </div>
    </li>
  );
}
