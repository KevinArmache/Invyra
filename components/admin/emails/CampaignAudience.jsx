"use client";

import ContactOriginPicker from "@/components/admin/emails/ContactOriginPicker";
import RecipientPicker from "@/components/admin/emails/RecipientPicker";
import RadioList from "@/components/common/RadioList";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * À qui part l'e-mail : l'équipe, une personne de l'équipe, ou les contacts
 * des invités selon leur événement.
 */
export default function CampaignAudience({
  audience,
  onAudienceChange,
  counts,
  origins,
  contactFilter,
  onContactFilterChange,
  recipient,
  onRecipientChange,
  recipientQuery,
}) {
  const { t } = useTranslation();
  const c = (key) => t(`portal.campaigns.${key}`);

  return (
    <>
      <RadioList
        legend={c("audience_question")}
        value={audience}
        onChange={onAudienceChange}
        options={["contacts", "all", "user"].map((value) => ({
          value,
          label: c(`audience_${value}`),
          description: c(`audience_${value}_desc`),
          aside: counts[value],
        }))}
      />
      {audience === "contacts" && (
        <ContactOriginPicker
          origins={origins}
          value={contactFilter}
          onChange={onContactFilterChange}
        />
      )}
      {audience === "user" && (
        <RecipientPicker
          value={recipient}
          onChange={onRecipientChange}
          initialQuery={recipientQuery}
        />
      )}
      {audience !== "user" && (
        <p className="text-xs leading-relaxed text-ink-400">{c("quota_hint")}</p>
      )}
    </>
  );
}
