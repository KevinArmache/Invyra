"use client";

import Field from "@/components/common/Field";
import FormSection from "@/components/common/FormSection";
import ItineraryField from "@/components/events/form/ItineraryField";
import TimeField from "@/components/events/form/TimeField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { dayInputValue } from "@/lib/invitation/dates";
import { stopsOf } from "@/lib/itinerary";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Champs d'un événement, partagés par la création et la modification.
 *
 * Non contrôlés : les valeurs sont lues à la soumission par FormData. Le jour
 * et l'heure sont deux champs séparés, parce qu'ils s'enregistrent séparément
 * (voir createEvent). L'itinéraire tient ses étapes et les place dans un champ
 * caché ; le lieu (location) en est déduit côté serveur.
 *
 * @param {object} [props.event]  événement à modifier
 */
export default function EventFields({ event = {}, children }) {
  const { t } = useTranslation();
  const f = (key) => t(`portal.events.form.${key}`);

  return (
    <div>
      <FormSection title={f("main_title")} hint={f("main_hint")}>
        <Field label={f("title")} htmlFor="event-title">
          <Input
            id="event-title"
            name="title"
            defaultValue={event.title ?? ""}
            placeholder={f("title_placeholder")}
            maxLength={160}
            required
            className="h-13 text-lg md:h-13 md:text-lg"
          />
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label={f("date")} htmlFor="event-date">
            <Input
              id="event-date"
              name="event_date"
              type="date"
              defaultValue={dayInputValue(event.eventDate)}
            />
          </Field>
          <TimeField defaultValue={event.time ?? ""} />
        </div>
      </FormSection>

      <FormSection title={f("place_title")} hint={f("place_hint")}>
        <ItineraryField defaultStops={event.id ? stopsOf(event) : undefined} />
      </FormSection>

      <FormSection title={f("guests_title")} hint={f("guests_hint")}>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label={f("dress_code")} htmlFor="event-dress">
            <Input
              id="event-dress"
              name="dress_code"
              defaultValue={event.dressCode ?? ""}
              placeholder={f("dress_code_placeholder")}
              maxLength={120}
            />
          </Field>
          <Field
            label={f("contact_phone")}
            htmlFor="event-contact-phone"
            hint={f("contact_phone_hint")}
          >
            <Input
              id="event-contact-phone"
              name="contact_phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={30}
              // Parenthèses, point et tiret échappés : les navigateurs récents
              // compilent `pattern` avec le drapeau `v`, qui les exige.
              pattern="[+0-9 \(\)\.\-]{6,30}"
              defaultValue={event.contactPhone ?? ""}
              placeholder={f("contact_phone_placeholder")}
              aria-describedby="event-contact-phone-hint"
            />
          </Field>
        </div>
        <Field label={f("message")} htmlFor="event-message" hint={f("message_hint")}>
          <Textarea
            id="event-message"
            name="custom_message"
            rows={3}
            defaultValue={event.customMessage ?? ""}
            aria-describedby="event-message-hint"
          />
        </Field>
        <Field label={f("description")} htmlFor="event-description">
          <Textarea
            id="event-description"
            name="description"
            rows={4}
            defaultValue={event.description ?? ""}
            placeholder={f("description_placeholder")}
          />
        </Field>
      </FormSection>

      {children}
    </div>
  );
}
