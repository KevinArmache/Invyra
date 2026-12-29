import Link from "next/link";

import { updateSubscription } from "@/app/actions/unsubscribe";
import BrandMark from "@/components/common/BrandMark";
import SubmitButton from "@/components/common/SubmitButton";
import { findSubscription } from "@/lib/email/subscription";
import { getTranslations } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getTranslations();
  return {
    title: t("unsubscribe.meta_title"),
    robots: { index: false, follow: false },
  };
}

/**
 * Adresse à demi masquée : le lien peut avoir été transféré, il n'a pas à
 * dévoiler l'adresse complète.
 */
function maskEmail(email) {
  const [local, domain] = String(email).split("@");
  if (!domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  const hidden = Math.max(1, Math.min(6, local.length - visible.length));
  return `${visible}${"•".repeat(hidden)}@${domain}`;
}

/**
 * Désabonnement des e-mails d'annonce, ouvert depuis le pied d'un e-mail
 * (voir lib/email/unsubscribe.js). Sans connexion : le jeton signé désigne
 * le compte, ou l'adresse d'un contact invité.
 *
 * Ouvrir la page ne change rien : c'est le bouton qui désabonne. Les
 * antivirus de messagerie ouvrent les liens d'eux-mêmes, un désabonnement
 * au premier affichage désabonnerait des gens qui n'ont rien demandé.
 */
export default async function UnsubscribePage({ searchParams }) {
  const { token, updated } = await searchParams;
  const tokenValue = typeof token === "string" ? token : "";
  const [subscription, { t }] = await Promise.all([
    findSubscription(tokenValue),
    getTranslations(),
  ]);

  const subscribed = Boolean(subscription?.subscribed);
  const email = subscription ? maskEmail(subscription.email) : "";
  let title;
  let description;
  if (!subscription) {
    title = t("unsubscribe.invalid_title");
    description = t("unsubscribe.invalid_desc");
  } else if (!subscribed) {
    title = t("unsubscribe.unsubscribed_title");
    description = t("unsubscribe.unsubscribed_desc").replace("{email}", email);
  } else if (updated === "1") {
    title = t("unsubscribe.resubscribed_title");
    description = t("unsubscribe.resubscribed_desc").replace("{email}", email);
  } else {
    title = t("unsubscribe.subscribed_title");
    description = t("unsubscribe.subscribed_desc").replace("{email}", email);
  }

  return (
    <main
      id="main"
      className="lit flex min-h-dvh flex-col items-center px-4 py-10 [--lit-x:50%] [--lit-y:38%] sm:px-6"
    >
      <BrandMark href="/" size="sm" />

      <div className="my-auto w-full max-w-lg py-10">
        <section className="paper plate-lg filet animate-arrive px-7 py-11 text-center shadow-elevation-3 sm:px-12 sm:py-14">
          <h1 className="display-3 text-ink-50">{title}</h1>
          <p className="mx-auto mt-4 max-w-sm leading-relaxed text-pretty text-ink-300">
            {description}
          </p>

          {subscription && (
            <>
              <form action={updateSubscription} className="mt-8">
                <input type="hidden" name="token" value={tokenValue} />
                <input type="hidden" name="subscribe" value={subscribed ? "0" : "1"} />
                <SubmitButton size="lg" variant={subscribed ? "default" : "outline"}>
                  {t(subscribed ? "unsubscribe.unsubscribe_btn" : "unsubscribe.resubscribe_btn")}
                </SubmitButton>
              </form>
              <p className="mx-auto mt-6 max-w-sm text-sm leading-relaxed text-pretty text-ink-400">
                {t(
                  subscription.hasAccount
                    ? "unsubscribe.events_note"
                    : "unsubscribe.invitations_note",
                )}
              </p>
            </>
          )}
        </section>

        <p className="mt-8 flex flex-wrap justify-center gap-x-7 gap-y-3 text-sm">
          {/* Un contact invité sans compte n'a pas de paramètres à ouvrir. */}
          {(!subscription || subscription.hasAccount) && (
            <Link href="/dashboard/settings" className="link">
              {t("unsubscribe.settings_link")}
            </Link>
          )}
          <Link href="/" className="link">
            {t("unsubscribe.home")}
          </Link>
        </p>
      </div>
    </main>
  );
}
