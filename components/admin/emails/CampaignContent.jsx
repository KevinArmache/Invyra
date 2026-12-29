"use client";

import Field from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CAMPAIGN_LIMITS } from "@/lib/email/campaign";
import { useTranslation } from "@/lib/i18n/Context";

/** Valeur du menu pour un message sans modèle : Radix refuse la chaîne vide. */
const FREE = "free";

/**
 * Ce que dit l'e-mail. Annoncer un modèle remplit les champs d'un texte
 * proposé et illustre l'e-mail de sa photo ; le texte reste modifiable.
 */
export default function CampaignContent({
  templates,
  templateId,
  onTemplateChange,
  fields,
  onFieldChange,
}) {
  const { t } = useTranslation();
  const c = (key) => t(`portal.campaigns.${key}`);
  const bind = (name, id) => ({
    id,
    value: fields[name],
    maxLength: CAMPAIGN_LIMITS[name],
    onChange: (event) => onFieldChange(name, event.target.value),
  });

  return (
    <>
      {templates.length > 0 && (
        <Field label={c("template_label")} htmlFor="campaign-template" hint={c("template_hint")}>
          <Select
            value={templateId || FREE}
            onValueChange={(value) => onTemplateChange(value === FREE ? "" : value)}
          >
            <SelectTrigger
              id="campaign-template"
              aria-describedby="campaign-template-hint"
              className="w-full"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={FREE}>{c("template_none")}</SelectItem>
              {templates.map((template) => (
                <SelectItem key={template.id} value={template.id}>
                  {template.name}
                  {template.category && (
                    <span className="text-ink-400">
                      {t(`common.categories.${template.category}`)}
                    </span>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <Field label={c("subject")} htmlFor="campaign-subject">
        <Input {...bind("subject", "campaign-subject")} required />
      </Field>
      <Field label={c("preheader")} htmlFor="campaign-preheader" hint={c("preheader_hint")}>
        <Input
          {...bind("preheader", "campaign-preheader")}
          aria-describedby="campaign-preheader-hint"
        />
      </Field>
      <Field label={c("heading")} htmlFor="campaign-heading">
        <Input {...bind("heading", "campaign-heading")} required />
      </Field>
      <Field label={c("message")} htmlFor="campaign-message" hint={c("message_hint")}>
        <Textarea
          {...bind("message", "campaign-message")}
          aria-describedby="campaign-message-hint"
          className="min-h-48"
          required
        />
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label={c("cta_label")} htmlFor="campaign-cta-label">
          <Input {...bind("ctaLabel", "campaign-cta-label")} />
        </Field>
        <Field label={c("cta_url")} htmlFor="campaign-cta-url" hint={c("cta_hint")}>
          <Input
            {...bind("ctaUrl", "campaign-cta-url")}
            placeholder="/templates"
            inputMode="url"
            aria-describedby="campaign-cta-url-hint"
          />
        </Field>
      </div>
    </>
  );
}
