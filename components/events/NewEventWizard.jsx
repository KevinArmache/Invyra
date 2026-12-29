"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";

import { createEvent } from "@/app/actions/event";
import { assignTemplateToEvent } from "@/app/actions/template";
import ActionBar from "@/components/common/ActionBar";
import EventFields from "@/components/events/form/EventFields";
import { PageHeader } from "@/components/shell/primitives";
import TemplateGallery from "@/components/templates/TemplateGallery";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { useLeaveAfterAction } from "@/hooks/useLeaveAfterAction";
import { useTranslation } from "@/lib/i18n/Context";

/** Où l'on en est : deux noms et un filet, l'étape en cours est allumée. */
function Steps({ current }) {
  const { t } = useTranslation();
  const steps = ["details", "template"];

  return (
    <ol className="mb-10 grid grid-cols-2 gap-4">
      {steps.map((key, index) => {
        const active = key === current;
        const done = steps.indexOf(current) > index;
        return (
          <li
            key={key}
            aria-current={active ? "step" : undefined}
            className={`border-t-2 pt-3 text-sm ${
              active || done ? "border-flame" : "border-ink-700"
            } ${active ? "text-ink-50" : "text-ink-400"}`}
          >
            <span data-numeric>{index + 1}.</span> {t(`portal.events.new.steps.${key}`)}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Création d'un événement en deux étapes : ses informations, puis son
 * invitation. Les invités s'ajoutent ensuite sur sa fiche, où l'on trouve
 * déjà la liste, l'import et le lien unique.
 *
 * L'événement existe dès la première étape, en brouillon : fermer la page à
 * la seconde ne perd rien.
 *
 * @param {string | null} [props.initialTemplateId]  modèle déjà choisi
 * @param {Record<string, boolean>} props.can  droits de la personne
 *   connectée ; sans « event.design », la seconde étape est passée
 */
export default function NewEventWizard({ templates, initialTemplateId = null, can }) {
  const { t } = useTranslation();
  const n = (key) => t(`portal.events.new.${key}`);
  const act = useAction();
  const leaveTo = useLeaveAfterAction();
  const [eventId, setEventId] = useState(null);
  const [templateId, setTemplateId] = useState(initialTemplateId);
  const [isPending, setIsPending] = useState(false);

  /**
   * Ouvre la fiche, à l'onglet des invités si la personne peut en ajouter. Les
   * boutons restent bloqués jusque-là : un second clic créerait un second
   * événement.
   */
  function finish(id) {
    setIsPending(true);
    leaveTo(`/dashboard/events/${id}${can["guest.edit"] ? "?tab=guests" : ""}`);
  }

  async function handleCreate(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setIsPending(true);
    const created = await act(() => createEvent(data));
    if (created && !can["event.design"]) {
      finish(created.id);
      return;
    }
    setIsPending(false);
    if (!created) return;
    setEventId(created.id);
    window.scrollTo({ top: 0 });
  }

  async function handleTemplate() {
    setIsPending(true);
    if (await act(() => assignTemplateToEvent(eventId, templateId))) finish(eventId);
    else setIsPending(false);
  }

  if (!eventId) {
    return (
      <div className="mx-auto max-w-5xl">
        <PageHeader title={n("title")} subtitle={n("subtitle")} />
        {can["event.design"] && <Steps current="details" />}
        <form onSubmit={handleCreate}>
          <EventFields />
          <ActionBar>
            <Button type="submit" size="lg" disabled={isPending}>
              {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {n(isPending ? "buttons.creating" : "buttons.continue")}
              {!isPending && <ArrowRight aria-hidden="true" />}
            </Button>
          </ActionBar>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={n("template_title")} subtitle={n("template_desc")} />
      <Steps current="template" />
      <TemplateGallery templates={templates} selectedId={templateId} onSelect={setTemplateId} />
      <ActionBar>
        <Button variant="ghost" size="lg" onClick={() => finish(eventId)} disabled={isPending}>
          {n("buttons.skip")}
        </Button>
        <Button size="lg" onClick={handleTemplate} disabled={isPending || !templateId}>
          {isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {n("buttons.continue_with_template")}
        </Button>
      </ActionBar>
    </div>
  );
}
