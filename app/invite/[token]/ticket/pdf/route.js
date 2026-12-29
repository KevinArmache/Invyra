import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";

import { getTicketByToken } from "@/app/actions/invitation";
import { eventMoment } from "@/lib/invitation/dates";
import { getTranslations } from "@/lib/i18n/server";
import { slugify } from "@/lib/pdf/filename";
import { pdfFonts } from "@/lib/pdf/fonts";
import TicketDocument from "@/lib/pdf/TicketDocument";
import { ticketQrPng } from "@/lib/qr";
import { formatTicketCode } from "@/lib/tickets";

/**
 * Billet d'un invité en PDF, téléchargé depuis sa page de billet.
 *
 * Même accès que l'invitation : le jeton suffit. Un invité qui n'a pas
 * confirmé n'a pas de billet (404).
 */

export async function GET(request, { params }) {
  const { token } = await params;

  const ticket = await getTicketByToken(token);
  if (!ticket?.guest.ticketCode) return new Response("Not found", { status: 404 });

  const { guest, event } = ticket;
  const [{ t, locale }, qr, fonts] = await Promise.all([
    getTranslations(),
    ticketQrPng(guest.ticketCode, 600),
    pdfFonts(),
  ]);
  const k = (key) => t(`invite.ticket.${key}`);

  const buffer = await renderToBuffer(
    createElement(TicketDocument, {
      event: {
        title: event.title,
        when: eventMoment(event, locale),
        location: event.location,
        contactPhone: event.contactPhone,
      },
      guest: {
        name: guest.name,
        pass:
          guest.people > 1
            ? k("pass_other").replace("{count}", String(guest.people))
            : k("pass_one"),
        code: formatTicketCode(guest.ticketCode),
      },
      qr,
      fonts,
      labels: {
        title: k("title"),
        when: k("when"),
        where: k("where"),
        contact: k("contact"),
        footer: k("show_at_entrance"),
      },
      locale,
    }),
  );

  const filename = `${k("pdf_filename")}-${slugify(event.title)}.pdf`;
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
