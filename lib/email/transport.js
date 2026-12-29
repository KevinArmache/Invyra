import nodemailer from "nodemailer";

/**
 * Envoi des e-mails d'Invyra par SMTP (Gmail : SSL sur le port 465, ou
 * STARTTLS sur le 587).
 *
 * Module serveur ordinaire, volontairement pas "use server" : ses exports
 * deviendraient des points d'entrée appelables depuis le navigateur, et
 * n'importe qui pourrait envoyer des e-mails en notre nom. Seuls des modules
 * serveur l'importent (server actions, hooks d'authentification).
 */

let transporter = null;

function smtpOptions() {
  const port = parseInt(process.env.SMTP_PORT || "465", 10);
  return {
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465, // true pour 465 (SSL), false pour 587 (STARTTLS)
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  };
}

/** Le message Nodemailer, signé Invyra. */
function envelope({ to, subject, text, html, attachments, headers }) {
  return {
    from: `"Invyra" <${process.env.SMTP_USER}>`,
    to,
    subject,
    text,
    html,
    ...(attachments?.length && { attachments }),
    ...(headers && { headers }),
  };
}

/**
 * Un e-mail isolé. Chaque appel ouvre sa propre connexion : pour en envoyer
 * plusieurs de suite, voir `withMailSession`.
 *
 * @param {{ to: string, subject: string, text: string, html: string, attachments?: object[], headers?: object }} message
 *   `attachments` : pièces jointes Nodemailer, par exemple une image en
 *   ligne référencée dans le HTML par `cid:` (QR code du billet).
 *   `headers` : en-têtes supplémentaires, par exemple `List-Unsubscribe`
 *   pour les e-mails d'annonce (voir lib/email/unsubscribe.js).
 * @returns {Promise<{ messageId: string }>}
 */
export function sendMail(message) {
  transporter ??= nodemailer.createTransport(smtpOptions());
  return transporter.sendMail(envelope(message));
}

/**
 * Plusieurs e-mails sur une seule connexion, donc une seule identification.
 * Gmail bloque un compte qui s'identifie trop souvent (« 454 4.7.0 Too many
 * login attempts ») : un envoi en nombre passe toujours par ici.
 *
 * La connexion s'ouvre au premier e-mail et se ferme avec la session.
 * Nodemailer la rouvre après un e-mail refusé. Si le serveur la coupe, l'e-mail en cours échoue au lieu d'être renvoyé en
 * silence : c'est à l'appelant de décider (voir `blockingMailError`).
 *
 * @template T
 * @param {(send: typeof sendMail) => Promise<T>} work  envoie ses e-mails l'un après l'autre
 * @returns {Promise<T>}
 */
export async function withMailSession(work) {
  const pool = nodemailer.createTransport({
    ...smtpOptions(),
    pool: true,
    maxConnections: 1,
    maxRequeues: 0,
    // Une fonction serveur dure 60 s : un serveur muet doit échouer avant.
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
  });
  try {
    return await work((message) => pool.sendMail(envelope(message)));
  } finally {
    pool.close();
  }
}

const CONNECTION_ERRORS = ["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS"];

/**
 * Une erreur qui touche tous les e-mails, et pas un destinataire. L'envoi
 * s'arrête alors sans mettre personne en échec.
 *
 * - `busy`  : refus passager, par exemple trop d'identifications d'affilée ;
 * - `quota` : nombre d'e-mails autorisé atteint ;
 * - `smtp`  : serveur injoignable ou identifiants refusés.
 *
 * Les codes 4xx annoncent un refus temporaire (RFC 5321), les 5xx un refus
 * définitif : un mot de passe faux donne 535, un excès de connexions 454.
 *
 * @returns {"busy" | "quota" | "smtp" | null}
 */
export function blockingMailError(error) {
  const code = error?.code;
  const status = error?.responseCode;
  const details = `${error?.response ?? ""} ${error?.message ?? ""}`;

  if (code === "EAUTH") return status >= 400 && status < 500 ? "busy" : "smtp";
  if (
    [421, 450, 451, 452, 454, 550, 552, 554].includes(status) &&
    /quota|limit|rate|too many|exceeded/i.test(details)
  ) {
    return "quota";
  }
  // 421 : le serveur ferme la connexion, quel que soit le destinataire.
  if (status === 421) return "busy";
  // Nodemailer ne donne pas de code quand la connexion partagée est coupée.
  if (CONNECTION_ERRORS.includes(code) || /after connection was closed/i.test(details)) return "smtp";
  return null;
}
