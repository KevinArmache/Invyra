"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { updateEvent } from "@/app/actions/event";
import ActionBar from "@/components/common/ActionBar";
import Choices from "@/components/common/Choices";
import FormSection from "@/components/common/FormSection";
import EventFields from "@/components/events/form/EventFields";
import { BackLink, PageHeader } from "@/components/shell/primitives";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useLeaveAfterAction } from "@/hooks/useLeaveAfterAction";
import { EVENT_STATUSES } from "@/lib/events/summary";
import { useTranslation } from "@/lib/i18n/Context";

/** Modification d'un événement. La barre d'enregistrement suit le défilement. */
export default function EditEventForm({ event }) {
  const { t } = useTranslation();
  const e = (key) => t(`portal.events.edit.${key}`);
  const act = useAction();
  const leaveTo = useLeaveAfterAction();
  const [status, setStatus] = useState(event.status || "draft");
  const [isSaving, setIsSaving] = useState(false);
  const href = `/dashboard/events/${event.id}`;

  async function handleSubmit(formEvent) {
    formEvent.preventDefault();
    const data = Object.fromEntries(new FormData(formEvent.currentTarget));
    setIsSaving(true);
    if (!(await act(() => updateEvent(event.id, { ...data, status })))) {
      setIsSaving(false);
      return;
    }
    // Le bouton reste bloqué jusqu'à la sortie de la page.
    toast.success(e("success"));
    leaveTo(href);
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={e("title")} back={<BackLink href={href}>{event.title}</BackLink>} />

      <form onSubmit={handleSubmit}>
        <EventFields event={event}>
          <FormSection title={e("status_label")} hint={e("status_hint")}>
            <Choices
              label={e("status_label")}
              value={status}
              onChange={setStatus}
              options={EVENT_STATUSES.map((value) => ({ value, label: e(`status_${value}`) }))}
            />
          </FormSection>
        </EventFields>

        <ActionBar>
          <Button type="button" variant="ghost" asChild>
            <Link href={href}>{t("common.cancel")}</Link>
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Loader2 className="animate-spin" aria-hidden="true" />}
            {t("common.save")}
          </Button>
        </ActionBar>
      </form>
    </div>
  );
}
