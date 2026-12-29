"use client";

import { useActionState, useEffect, useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { Loader2, Phone } from "lucide-react";

import { joinEvent } from "@/app/actions/public-link";
import BrandMark from "@/components/common/BrandMark";
import Field from "@/components/common/Field";
import SeatStepper from "@/components/common/SeatStepper";
import InvitationPreview from "@/components/invitation/InvitationPreview";
import PhoneScreen from "@/components/invitation/PhoneScreen";
import Backdrop from "@/components/site/Backdrop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/lib/i18n/Context";
import { eventDayLabel, timeLabel } from "@/lib/invitation/dates";

/**
 * Délai avant de réécrire l'aperçu avec le nom saisi : chaque changement
 * recharge l'iframe, on attend donc que l'invité marque une pause.
 */
const PREVIEW_DELAY = 450;

/**
 * Réseau coupé pendant l'envoi : sans ceci, React remplacerait toute la page
 * par l'écran d'erreur, et l'invité perdrait ce qu'il a écrit.
 */
async function join(previousState, formData) {
  try {
    return await joinEvent(previousState, formData);
  } catch (error) {
    // Une inscription réussie redirige, et Next le signale par une exception.
    unstable_rethrow(error);
    console.error(error);
    return { error: "unknown" };
  }
}

/**
 * Page du lien unique (app/join/[slug]/page.jsx) : l'invité écrit son nom, qui
 * s'inscrit sur l'aperçu du vrai modèle pendant qu'il tape, puis son téléphone.
 * L'action joinEvent crée son invitation personnelle et l'y envoie.
 *
 * L'aperçu montre l'écran d'ouverture (enveloppe, cachet…), qui porte le nom de
 * l'invité. Il ne reçoit ni les touchers ni le clavier : l'invité l'ouvrira sur
 * sa vraie invitation.
 *
 * @param {boolean} props.full  limite d'invités atteinte : pas de formulaire
 */
export default function JoinExperience({ slug, event, maxSeats = 1, full = false }) {
  const { t, locale } = useTranslation();
  const j = (key) => t(`join.${key}`);
  const [state, formAction, pending] = useActionState(join, null);
  const [name, setName] = useState("");
  const [previewName, setPreviewName] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setPreviewName(name.trim()), PREVIEW_DELAY);
    return () => clearTimeout(timer);
  }, [name]);

  const day = eventDayLabel(event.eventDate, locale);
  // Le lien a pu se remplir ou se fermer pendant que la page était ouverte.
  const ended = full ? "full" : ["full", "closed"].find((reason) => reason === state?.error);

  return (
    <div className="relative isolate min-h-dvh overflow-clip">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-[34rem] [mask-image:linear-gradient(black_35%,transparent)] lg:h-svh"
      >
        <Backdrop scene="request" />
        <div className="absolute inset-0 bg-ink-900/55" />
      </div>

      <header className="mx-auto flex h-16 max-w-6xl items-center px-5 sm:px-8">
        <BrandMark href="/" size="sm" />
      </header>

      <main
        id="main"
        className="mx-auto grid max-w-6xl grid-cols-[8.25rem_minmax(0,1fr)] items-center gap-x-5 gap-y-6 px-5 pt-3 pb-14 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-8 sm:px-8 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_28rem] lg:grid-rows-[auto_auto] lg:content-center lg:gap-x-16 lg:gap-y-8 lg:pb-16"
      >
        <div
          inert
          aria-hidden="true"
          className="relative aspect-390/693 w-full overflow-hidden rounded-xl border border-ink-600 bg-ink-950 shadow-elevation-3 lg:row-span-2 lg:mx-auto lg:w-auto lg:max-w-full lg:h-[min(46rem,calc(100dvh-9rem))] lg:rounded-[1.4rem]"
        >
          <PhoneScreen>
            <InvitationPreview
              template={event.invitationTemplate}
              event={event}
              guestName={previewName || j("preview_name")}
            />
          </PhoneScreen>
        </div>

        <div className="min-w-0 lg:self-end">
          <p className="text-sm text-ink-300">{j("eyebrow")}</p>
          <h1 className="display-4 mt-2 wrap-break-word text-ink-50 sm:text-5xl lg:text-6xl">
            {event.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-100 sm:text-base">
            {day && <span className="block">{day}</span>}
            {event.time && <span className="block">{timeLabel(event.time, locale)}</span>}
            {event.location && (
              <span className="block wrap-break-word text-ink-300">{event.location}</span>
            )}
          </p>
        </div>

        <div className="col-span-full lg:col-span-1 lg:col-start-2 lg:self-start">
          {ended ? (
            <LinkEnded reason={ended} phone={event.contactPhone} j={j} />
          ) : (
            <form
              action={formAction}
              noValidate
              className="paper plate-lg filet relative grid gap-5 px-6 py-7 shadow-elevation-3 sm:px-8 sm:py-8"
            >
              <p className="leading-relaxed text-pretty text-ink-300">{j("intro")}</p>
              <input type="hidden" name="slug" value={slug} />
              <JoinFields
                name={name}
                onName={setName}
                maxSeats={maxSeats}
                invalid={state?.field}
                t={t}
                j={j}
              />
              {state?.error && (
                <p role="alert" className="border-l-2 border-negative pl-3 text-sm leading-relaxed text-negative">
                  {j(`errors.${state.error}`)}
                </p>
              )}
              <Button type="submit" size="lg" disabled={pending} className="w-full">
                {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                {j(pending ? "submitting" : "submit")}
              </Button>
              <p className="text-xs leading-relaxed text-pretty text-ink-400">{j("privacy")}</p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

/**
 * Champs pilotés par React : il vide les champs libres d'un formulaire après
 * son action, et l'invité perdrait sa saisie à la moindre erreur.
 */
function JoinFields({ name, onName, maxSeats, invalid, t, j }) {
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [seats, setSeats] = useState(1);

  return (
    <>
      <input type="hidden" name="seats" value={seats} />
      {/* Piège à robots : invisible et hors du parcours clavier. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Field label={j("name_label")} htmlFor="join-name" hint={j("name_hint")}>
        <Input
          id="join-name"
          name="name"
          value={name}
          onChange={(event) => onName(event.target.value)}
          autoComplete="name"
          maxLength={120}
          required
          aria-invalid={invalid === "name" || undefined}
          aria-describedby="join-name-hint"
        />
      </Field>
      <Field label={j("phone_label")} htmlFor="join-phone">
        <Input
          id="join-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="+243 81 234 5678"
          maxLength={30}
          required
          aria-invalid={invalid === "phone" || undefined}
        />
      </Field>
      <Field
        label={
          <>
            {j("email_label")} <span className="font-normal text-ink-400">{t("common.optional")}</span>
          </>
        }
        htmlFor="join-email"
        hint={j("email_hint")}
      >
        <Input
          id="join-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          maxLength={200}
          aria-invalid={invalid === "email" || undefined}
          aria-describedby="join-email-hint"
        />
      </Field>
      {maxSeats > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-ink-700 py-4">
          <p className="text-sm font-medium text-ink-100">{j("seats_label")}</p>
          <SeatStepper
            value={seats}
            max={maxSeats}
            onChange={setSeats}
            label={j("seats_label")}
            lessLabel={t("common.fewer_people")}
            moreLabel={t("common.more_people")}
          />
        </div>
      )}
    </>
  );
}

/** Le lien ne prend plus d'inscription : complet, ou fermé par les hôtes. */
function LinkEnded({ reason, phone, j }) {
  const dial = String(phone ?? "").replace(/[^\d+]/g, "");
  return (
    <div role="status" className="paper plate-lg filet px-6 py-7 shadow-elevation-3 sm:px-8 sm:py-9">
      <h2 className="display-4 text-ink-50">{j(`${reason}_title`)}</h2>
      <p className="mt-3 leading-relaxed text-pretty text-ink-300">{j(`${reason}_desc`)}</p>
      {dial && (
        <Button asChild size="lg" className="mt-6 max-sm:w-full">
          <a href={`tel:${dial}`}>
            <Phone aria-hidden="true" />
            {phone}
          </a>
        </Button>
      )}
    </div>
  );
}
