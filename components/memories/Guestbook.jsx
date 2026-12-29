"use client";

import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteMyMessage, postGuestbookMessage } from "@/app/actions/memories";
import ConfirmButton from "@/components/common/ConfirmButton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/useAction";
import { useTranslation } from "@/lib/i18n/Context";
import { recordedDay } from "@/lib/invitation/dates";

const MESSAGE_MAX = 500;
/** On ne compte les caractères restants que lorsqu'ils viennent à manquer. */
const COUNT_BELOW = 100;
/** Messages montrés d'abord : sur téléphone, les photos sont juste dessous. */
const FIRST = 4;
const MORE = 20;

/**
 * Livre d'or de l'événement, vu par un invité : il écrit, lit les messages
 * des autres invités et peut supprimer les siens.
 */
export default function Guestbook({ token, initialMessages, enabled }) {
  const { t, locale } = useTranslation();
  const m = (key) => t(`invite.memories.${key}`);
  const act = useAction();
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const [limit, setLimit] = useState(FIRST);
  const remaining = MESSAGE_MAX - text.length;

  async function handleSubmit(event) {
    event.preventDefault();
    setPosting(true);
    const message = await act(() => postGuestbookMessage(token, text));
    setPosting(false);
    if (!message) return;
    setMessages((current) => [message, ...current]);
    setText("");
    toast.success(m("guestbook_posted"));
  }

  async function handleDelete(id) {
    if (!(await act(() => deleteMyMessage(token, id)))) return false;
    setMessages((current) => current.filter((message) => message.id !== id));
    toast.success(m("deleted"));
  }

  return (
    <section aria-labelledby="guestbook-title">
      <h2 id="guestbook-title" className="display-4 text-ink-50">
        {m("guestbook_title")}
      </h2>

      {enabled ? (
        <form onSubmit={handleSubmit} className="mt-5 grid gap-3">
          <Textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={m("guestbook_placeholder")}
            aria-label={m("guestbook_placeholder")}
            maxLength={MESSAGE_MAX}
            rows={3}
          />
          <div className="flex items-center justify-between gap-4">
            <p aria-live="polite" data-numeric className="text-sm text-ink-300">
              {remaining <= COUNT_BELOW &&
                m("guestbook_remaining").replace("{count}", String(remaining))}
            </p>
            <Button type="submit" disabled={posting || !text.trim()}>
              {posting && <Loader2 className="animate-spin" aria-hidden="true" />}
              {m("guestbook_submit")}
            </Button>
          </div>
        </form>
      ) : (
        <p className="mt-4 leading-relaxed text-ink-300">{m("guestbook_disabled")}</p>
      )}

      {enabled && messages.length === 0 && (
        <p className="mt-6 leading-relaxed text-ink-300">{m("guestbook_empty")}</p>
      )}

      {messages.length > 0 && (
        <ul className="mt-7 grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {messages.slice(0, limit).map((message) => (
            <li key={message.id} className="paper plate animate-arrive px-5 pt-5 pb-3.5">
              <p className="leading-relaxed whitespace-pre-line text-ink-50 wrap-break-word">
                {message.message}
              </p>
              <div className="mt-2 flex items-end justify-between gap-3">
                {/* Chacun signe à la plume ; la date reste dans notre écriture. */}
                <p className="min-w-0">
                  <span className="script block py-0.5 text-[1.65rem] leading-tight wrap-break-word text-ink-50">
                    {message.name}
                  </span>
                  <span className="text-xs text-ink-400">
                    {recordedDay(message.createdAt, locale, { month: "long", year: undefined })}
                  </span>
                </p>
                {message.mine && (
                  <ConfirmButton
                    title={m("delete_message_confirm")}
                    description={m("delete_message_desc")}
                    confirmLabel={m("delete")}
                    destructive
                    onConfirm={() => handleDelete(message.id)}
                  >
                    <Button variant="ghost" size="icon-sm" aria-label={m("delete")} className="-mr-2">
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </ConfirmButton>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {messages.length > limit && (
        <Button variant="outline" className="mt-5" onClick={() => setLimit(limit + MORE)}>
          {m("guestbook_more").replace("{count}", String(messages.length - limit))}
        </Button>
      )}
    </section>
  );
}
