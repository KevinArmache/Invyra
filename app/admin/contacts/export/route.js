import { requirePermission } from "@/app/actions/auth";
import { contactView, contactsWhere, CONTACT_SELECT } from "@/lib/guests/contacts";
import { getTranslations } from "@/lib/i18n/server";
import { prisma } from "@/lib/prisma";

/**
 * Répertoire des contacts en CSV, téléchargé depuis Admin › Contacts. `?q=`
 * garde la recherche en cours.
 *
 * Écrit pour s'ouvrir d'un double-clic dans Excel en français : BOM pour les
 * accents, et point-virgule comme séparateur. Pas de ligne « sep=; » : avec
 * elle, Excel ignore le BOM et les accents sont illisibles.
 */

const SEPARATOR = ";";

/**
 * Cellule entre guillemets. Un texte saisi par un invité qui commence comme
 * une formule (=, +, -, @) est précédé d'une apostrophe : le tableur
 * l'affiche au lieu de l'exécuter.
 */
function cell(value) {
  const text = String(value ?? "").replace(/[\r\n\t]+/g, " ").trim();
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Numéro écrit ="0812345678" : lu comme un nombre, il perdrait son « + » ou
 * son zéro initial. Réservé à ce qui n'a que des chiffres.
 */
function phoneCell(phone) {
  return /^\+?\d+$/.test(phone) ? `"=""${phone}"""` : cell(phone);
}

export async function GET(request) {
  // proxy.js ne vérifie que la présence du cookie : le droit se contrôle ici.
  await requirePermission("contact.manage");

  const query = new URL(request.url).searchParams.get("q");
  const [contacts, { t, locale }] = await Promise.all([
    prisma.contact.findMany({
      where: contactsWhere(query),
      select: CONTACT_SELECT,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    getTranslations(),
  ]);

  const dateFormat = new Intl.DateTimeFormat(locale === "fr" ? "fr-FR" : "en-US", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
  const day = (date) => (date ? dateFormat.format(date) : "");

  const header = ["name", "email", "phone", "event", "event_date", "source", "date"].map(
    (key) => cell(t(`portal.admin.contacts_col_${key}`)),
  );
  const rows = contacts.map(contactView).map((contact) => [
    cell(contact.name),
    cell(contact.email),
    phoneCell(contact.phone),
    cell(contact.eventTitle),
    cell(day(contact.eventDate)),
    cell(t(`portal.admin.contacts_source_${contact.source}`)),
    cell(day(contact.createdAt)),
  ]);

  const lines = [header, ...rows].map((row) => row.join(SEPARATOR));
  const body = `\uFEFF${lines.join("\r\n")}\r\n`;
  const today = new Date().toISOString().slice(0, 10);

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="contacts-invyra-${today}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
