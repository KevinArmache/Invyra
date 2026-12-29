"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Loader2, Send, UserRound } from "lucide-react";
import { toast } from "sonner";

import {
  countContacts,
  launchCampaign,
  previewCampaign,
  sendCampaignTest,
} from "@/app/actions/campaign";
import CampaignAudience from "@/components/admin/emails/CampaignAudience";
import CampaignContent from "@/components/admin/emails/CampaignContent";
import EmailPreviewDialog from "@/components/admin/emails/EmailPreviewDialog";
import { canReceive } from "@/components/admin/emails/RecipientPicker";
import ActionBar from "@/components/common/ActionBar";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import FormSection from "@/components/common/FormSection";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/useAction";
import { READY_EMAILS, blanksIn, templateAnnouncement } from "@/lib/email/campaign";
import { formatCount } from "@/lib/i18n/config";
import { useTranslation } from "@/lib/i18n/Context";

const EMPTY_FIELDS = {
  subject: "",
  preheader: "",
  heading: "",
  message: "",
  ctaLabel: "",
  ctaUrl: "",
};

/**
 * Rédaction d'un e-mail d'annonce, dans l'ordre d'un courrier : à qui, puis
 * quoi (un type d'e-mail, dont le texte se préremplit, ou un message libre),
 * puis l'aperçu, le test et l'envoi. L'envoi lui-même se déroule sur sa page
 * (CampaignSender).
 *
 * Aux contacts des invités, le remerciement est proposé d'abord.
 *
 * @param {Array<{id: string, name: string, category: string|null}>} props.templates  modèles publics
 * @param {{all: number}} props.audienceCounts
 * @param {{total: number, origins: object[]}} props.contactAudience  contacts
 *   invités joignables et leurs événements (voir getContactAudience)
 * @param {"all"|"contacts"} [props.initialAudience]
 * @param {string} [props.initialTemplateId]  modèle choisi depuis la galerie
 * @param {object|null} [props.initialRecipient]  personne choisie depuis la
 *   page de l'équipe
 */
export default function CampaignComposer({
  templates,
  audienceCounts,
  contactAudience,
  initialAudience = "all",
  initialTemplateId,
  initialRecipient,
}) {
  const { t, locale } = useTranslation();
  const c = (key) => t(`portal.campaigns.${key}`);
  const router = useRouter();
  const act = useAction();

  const initialTemplate = templates.find((item) => item.id === initialTemplateId);
  const [templateId, setTemplateId] = useState(initialTemplate?.id ?? "");
  const [kind, setKind] = useState(() => {
    if (initialTemplate) return "template";
    return initialAudience === "contacts" ? "thanks" : "free";
  });
  // Un brouillon par type d'e-mail : passer de l'un à l'autre n'efface rien.
  const [drafts, setDrafts] = useState(() => ({
    ...READY_EMAILS,
    template: initialTemplate ? templateAnnouncement(initialTemplate) : EMPTY_FIELDS,
    free: EMPTY_FIELDS,
  }));
  const fields = drafts[kind];
  const blanks = blanksIn(fields);

  const [audience, setAudience] = useState(initialRecipient ? "user" : initialAudience);
  // Un compte désabonné n'est pas retenu : le sélecteur le montre, avec la
  // raison (sa recherche part de son adresse).
  const [recipient, setRecipient] = useState(
    canReceive(initialRecipient) ? initialRecipient : null,
  );
  const [contactFilter, setContactFilter] = useState({ source: null, origins: [] });
  const [contactCount, setContactCount] = useState(contactAudience.total); // null : calcul
  const countRequest = useRef(0);

  const [pending, setPending] = useState(null); // "preview" | "test"
  const [preview, setPreview] = useState(null); // { subject, html }
  const [confirming, setConfirming] = useState(false);

  const toPerson = audience === "user";
  const count = {
    all: audienceCounts.all,
    user: recipient ? 1 : 0,
    contacts: contactCount,
  }[audience];
  const ready = Boolean(
    fields.subject.trim() &&
      fields.heading.trim() &&
      fields.message.trim() &&
      (kind !== "template" || templateId),
  );
  const people = (key) =>
    toPerson && recipient
      ? c(`${key}_person`).replace("{name}", recipient.name || recipient.email)
      : c(`${key}_${count === 1 ? "one" : "other"}`).replace("{count}", formatCount(count ?? 0, locale));

  const input = {
    ...fields,
    templateId: kind === "template" ? templateId : "",
    audience,
    recipientId: toPerson ? (recipient?.id ?? "") : "",
    contactFilter: audience === "contacts" ? contactFilter : null,
  };

  // Le nombre vient du serveur : une adresse peut avoir plusieurs fiches, les
  // totaux des événements ne s'additionnent pas. Seule la dernière réponse compte.
  async function chooseContacts(next) {
    const request = ++countRequest.current;
    setContactFilter(next);
    setContactCount(null);
    const result = await act(async () => ({ count: await countContacts(next) }));
    if (request === countRequest.current) setContactCount(result?.count ?? 0);
  }

  function chooseTemplate(id) {
    setTemplateId(id);
    const template = templates.find((item) => item.id === id);
    if (template) {
      setDrafts((current) => ({ ...current, template: templateAnnouncement(template) }));
    }
  }

  async function run(name, action) {
    setPending(name);
    const result = await act(action);
    setPending(null);
    return result;
  }

  async function handlePreview() {
    const result = await run("preview", () => previewCampaign(input));
    if (result) setPreview(result);
  }

  async function handleTest() {
    const result = await run("test", () => sendCampaignTest(input));
    if (result) toast.success(c("test_sent").replace("{email}", result.email));
  }

  async function handleLaunch() {
    const result = await act(() => launchCampaign(input));
    if (!result) return false;
    router.push(`/admin/emails/${result.id}?start=1`);
  }

  const spinner = <Loader2 className="animate-spin" aria-hidden="true" />;

  return (
    <div>
      <FormSection title={c("audience_title")} hint={c("audience_desc")}>
        <CampaignAudience
          audience={audience}
          onAudienceChange={setAudience}
          counts={{ all: audienceCounts.all, contacts: contactAudience.total }}
          origins={contactAudience.origins}
          contactFilter={contactFilter}
          onContactFilterChange={chooseContacts}
          recipient={recipient}
          onRecipientChange={setRecipient}
          recipientQuery={recipient ? "" : initialRecipient?.email}
        />
      </FormSection>
      <FormSection title={c("content_title")} hint={c("content_desc")}>
        <CampaignContent
          kind={kind}
          onKindChange={setKind}
          templates={templates}
          templateId={templateId}
          onTemplateChange={chooseTemplate}
          fields={fields}
          onFieldChange={(name, value) =>
            setDrafts((current) => ({ ...current, [kind]: { ...current[kind], [name]: value } }))
          }
          blanks={blanks}
        />
      </FormSection>

      <ActionBar>
        <Button
          variant="outline"
          size="lg"
          onClick={handlePreview}
          disabled={!ready || pending !== null}
        >
          {pending === "preview" ? spinner : <Eye aria-hidden="true" />}
          {c("preview")}
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={handleTest}
          disabled={!ready || pending !== null}
        >
          {pending === "test" ? spinner : <UserRound aria-hidden="true" />}
          {c("send_test")}
        </Button>
        <Button
          size="lg"
          onClick={() => setConfirming(true)}
          disabled={!ready || blanks.length > 0 || pending !== null || !count}
        >
          {count === null ? spinner : <Send aria-hidden="true" />}
          {count === null ? c("counting") : people("send")}
        </Button>
      </ActionBar>

      <EmailPreviewDialog preview={preview} onClose={() => setPreview(null)} />
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title={people("confirm")}
        description={c(toPerson ? "confirm_body_person" : "confirm_body")}
        confirmLabel={c("confirm_send")}
        onConfirm={handleLaunch}
      />
    </div>
  );
}
