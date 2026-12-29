"use client";

import Choices from "@/components/common/Choices";
import Field from "@/components/common/Field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CAMPAIGN_LIMITS, EMAIL_KINDS } from "@/lib/email/campaign";
import { useTranslation } from "@/lib/i18n/Context";
import { TEMPLATE_CATEGORIES, normalizeCategory } from "@/lib/templates/categories";

/** Les modèles rangés par occasion, dans l'ordre de la galerie. */
function byCategory(templates) {
  return [...TEMPLATE_CATEGORIES, null]
    .map((category) => ({
      category,
      items: templates.filter((template) => normalizeCategory(template.category) === category),
    }))
    .filter(({ items }) => items.length > 0);
}

/**
 * Ce que dit l'e-mail. Son type (remerciement, maintenance…) propose un texte,
 * qui reste modifiable ; l'annonce d'un modèle de la galerie demande lequel, et
 * sa photo illustre l'e-mail.
 *
 * @param {string} props.kind       un des EMAIL_KINDS
 * @param {string[]} props.blanks   ce qui reste à écrire dans le texte proposé
 */
export default function CampaignContent({
  kind,
  onKindChange,
  templates,
  templateId,
  onTemplateChange,
  fields,
  onFieldChange,
  blanks,
}) {
  const { t } = useTranslation();
  const c = (key) => t(`portal.campaigns.${key}`);
  const kinds = EMAIL_KINDS.filter((value) => value !== "template" || templates.length > 0);
  const bind = (name, id) => ({
    id,
    value: fields[name],
    maxLength: CAMPAIGN_LIMITS[name],
    onChange: (event) => onFieldChange(name, event.target.value),
  });

  return (
    <>
      <Field label={c("kind")} hint={c(`kind_${kind}_desc`)}>
        <Choices
          label={c("kind")}
          value={kind}
          onChange={onKindChange}
          options={kinds.map((value) => ({ value, label: c(`kind_${value}`) }))}
        />
      </Field>
      {kind === "template" && (
        <Field label={c("template_label")} htmlFor="campaign-template">
          <Select value={templateId} onValueChange={onTemplateChange}>
            <SelectTrigger id="campaign-template" className="w-full">
              <SelectValue placeholder={c("template_choose")} />
            </SelectTrigger>
            <SelectContent>
              {byCategory(templates).map(({ category, items }) => (
                <SelectGroup key={category ?? "none"}>
                  <SelectLabel>{t(`common.categories.${category ?? "none"}`)}</SelectLabel>
                  {items.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <div role="status" className="empty:hidden">
        {blanks.length > 0 && (
          <p className="border-l-2 border-caution pl-4 text-sm leading-relaxed text-ink-100">
            {c("blanks").replace("{blanks}", blanks.join(", "))}
          </p>
        )}
      </div>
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
