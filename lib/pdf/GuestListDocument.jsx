import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import { PALETTE } from "@/lib/brand/palette";
import { ANSWERS } from "@/lib/guests/answers";
import { dotted } from "@/lib/i18n/typography";
import Lotus from "@/lib/pdf/Lotus";

/**
 * Liste des invités d'un événement au format PDF (A4), générée côté serveur
 * par app/dashboard/events/[id]/guests/pdf/route.js.
 *
 * Un document de travail, qu'on imprime et qu'on annote : fond blanc, filets
 * fins, une ligne par invité. Les réponses portent les mêmes repères qu'à
 * l'écran (components/common/Rsvp.jsx) ; leur forme change avec leur couleur,
 * pour rester lisibles en noir et blanc.
 *
 * Tous les textes arrivent déjà traduits dans `labels`.
 */

const LINE = PALETTE.paperLine;

/** Largeur de chaque colonne du tableau. */
const COLUMNS = {
  index: "4%",
  name: "24%",
  contact: "26%",
  answer: "13%",
  people: "6%",
  arrived: "10%",
  notes: "17%",
};

/** Les totaux en personnes, après les réponses. */
const PEOPLE = ["expected", "arrived"];

const MARKS = {
  confirmed: { backgroundColor: PALETTE.paperFlame },
  maybe: { borderWidth: 1.2, borderColor: PALETTE.paperFlame },
  waiting: { backgroundColor: PALETTE.paperMuted },
  declined: { borderWidth: 0.8, borderColor: PALETTE.paperMuted },
};

const stylesFor = (fonts) =>
  StyleSheet.create({
    page: {
      paddingTop: 36,
      paddingBottom: 56,
      paddingHorizontal: 36,
      fontFamily: fonts.text,
      fontSize: 8.5,
      color: PALETTE.paperInk,
      backgroundColor: "#ffffff",
    },
    top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    brand: { flexDirection: "row", alignItems: "center" },
    brandName: { marginLeft: 6, fontFamily: fonts.title, fontSize: 16 },
    kind: { fontSize: 9, color: PALETTE.paperSoft },
    title: { marginTop: 22, fontFamily: fonts.title, fontSize: 32, lineHeight: 1.05 },
    meta: { marginTop: 6, fontSize: 9.5, lineHeight: 1.45, color: PALETTE.paperSoft },
    figures: {
      marginTop: 18,
      flexDirection: "row",
      borderTopWidth: 0.8,
      borderTopColor: PALETTE.metal,
      borderBottomWidth: 0.5,
      borderBottomColor: LINE,
    },
    figure: { flex: 1, paddingVertical: 9, paddingLeft: 8 },
    figureNext: { borderLeftWidth: 0.5, borderLeftColor: LINE },
    // Les deux derniers comptent des personnes, pas des invités.
    figurePeople: { flex: 1.35 },
    figureValue: { fontFamily: fonts.title, fontSize: 21, lineHeight: 1 },
    figureLabel: { marginTop: 4, flexDirection: "row", alignItems: "center" },
    figureName: { fontSize: 7, color: PALETTE.paperSoft },
    mark: { width: 5, height: 5, borderRadius: 2.5, marginRight: 4 },
    table: { marginTop: 18 },
    head: {
      flexDirection: "row",
      paddingVertical: 6,
      borderBottomWidth: 0.8,
      borderBottomColor: PALETTE.metal,
    },
    headCell: { paddingRight: 8, fontSize: 7.5, color: PALETTE.paperSoft },
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingVertical: 6,
      borderBottomWidth: 0.5,
      borderBottomColor: LINE,
    },
    // `fontSize` à côté de `lineHeight` : sans lui, react-pdf calcule
    // l'interligne sur sa taille par défaut (18 pt), pas sur celle héritée.
    cell: { paddingRight: 8, fontSize: 8.5, lineHeight: 1.35 },
    name: { fontWeight: 700 },
    soft: { color: PALETTE.paperSoft },
    small: { fontSize: 7.5, lineHeight: 1.35, color: PALETTE.paperSoft },
    answer: { flexDirection: "row", alignItems: "center" },
    empty: { marginTop: 24, textAlign: "center", color: PALETTE.paperSoft },
    footer: {
      position: "absolute",
      left: 36,
      right: 36,
      bottom: 24,
      flexDirection: "row",
      justifyContent: "space-between",
      paddingTop: 6,
      borderTopWidth: 0.5,
      borderTopColor: LINE,
      fontSize: 7,
      color: PALETTE.paperSoft,
    },
  });

/** Au-delà, une adresse ne tient plus sur une ligne de sa colonne. */
const EMAIL_LINE = 30;

/**
 * Adresse e-mail. Trop longue, elle se coupe avant un point ou avant
 * « @domaine », sans tiret ajouté.
 */
function Email({ value, style }) {
  if (value.length <= EMAIL_LINE) return <Text style={style}>{value}</Text>;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {value.split(/(?=[@.])/).map((piece, index) => (
        <Text key={index} style={style}>
          {piece}
        </Text>
      ))}
    </View>
  );
}

/**
 * @param {object} props
 * @param {{ title: string, when?: string, location?: string, contactPhone?: string }} props.event
 * @param {Array<{ id: string, name: string, email?: string, phone?: string, seats: number, people: number, arrived: string, answer: "confirmed"|"maybe"|"waiting"|"declined", notes?: string }>} props.guests
 *   `people` : personnes annoncées par un confirmé, sinon ses places, zéro s'il
 *   ne vient pas ;
 *   `arrived` : heure et nombre de personnes entrées, ou ""
 * @param {{ total: number, confirmed: number, maybe: number, waiting: number, declined: number, expected: number, arrived: number }} props.summary
 * @param {object} props.fonts   familles rendues par pdfFonts()
 * @param {object} props.labels  textes traduits (voir la route)
 * @param {string} props.locale
 */
export default function GuestListDocument({ event, guests, summary, fonts, labels, locale }) {
  const styles = stylesFor(fonts);
  const meta = dotted([event.when, event.location]);

  return (
    <Document
      title={`${labels.title} · ${event.title}`}
      author="Invyra"
      creator="Invyra"
      producer="Invyra"
      language={locale}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.top}>
          <View style={styles.brand}>
            <Lotus width={20} color={PALETTE.metal} />
            <Text style={styles.brandName}>Invyra</Text>
          </View>
          <Text style={styles.kind}>{labels.title}</Text>
        </View>

        <Text style={styles.title}>{event.title}</Text>
        {meta !== "" && <Text style={styles.meta}>{meta}</Text>}
        {event.contactPhone && (
          <Text style={styles.meta}>
            {labels.contact} {event.contactPhone}
          </Text>
        )}

        <View style={styles.figures}>
          {["total", ...ANSWERS, ...PEOPLE].map((key, index) => (
            <View
              key={key}
              style={[
                styles.figure,
                index > 0 ? styles.figureNext : {},
                PEOPLE.includes(key) ? styles.figurePeople : {},
              ]}
            >
              <Text style={styles.figureValue}>{summary[key]}</Text>
              <View style={styles.figureLabel}>
                {MARKS[key] && <View style={[styles.mark, MARKS[key]]} />}
                <Text style={styles.figureName}>{labels.summary[key]}</Text>
              </View>
            </View>
          ))}
        </View>

        {guests.length === 0 ? (
          <Text style={styles.empty}>{labels.empty}</Text>
        ) : (
          <View style={styles.table}>
            {/* `fixed` : l'en-tête des colonnes se répète en haut de chaque page. */}
            <View style={styles.head} fixed>
              {Object.entries(COLUMNS).map(([key, width]) => (
                <Text key={key} style={[styles.headCell, { width }]}>
                  {labels.columns[key] ?? ""}
                </Text>
              ))}
            </View>

            {guests.map((guest, index) => (
              <View key={guest.id} style={styles.row} wrap={false}>
                <Text style={[styles.cell, styles.soft, { width: COLUMNS.index }]}>
                  {index + 1}
                </Text>
                <View style={[styles.cell, { width: COLUMNS.name }]}>
                  <Text style={styles.name}>{guest.name}</Text>
                  {guest.seats > 1 && (
                    <Text style={styles.small}>
                      {labels.seats.replace("{count}", String(guest.seats))}
                    </Text>
                  )}
                </View>
                <View style={[styles.cell, { width: COLUMNS.contact }]}>
                  {guest.phone && <Text>{guest.phone}</Text>}
                  {guest.email && <Email value={guest.email} style={styles.small} />}
                </View>
                <View style={[styles.cell, styles.answer, { width: COLUMNS.answer }]}>
                  <View style={[styles.mark, MARKS[guest.answer]]} />
                  <Text>{labels.answers[guest.answer]}</Text>
                </View>
                <Text style={[styles.cell, { width: COLUMNS.people }]}>{guest.people || ""}</Text>
                <Text style={[styles.cell, { width: COLUMNS.arrived }]}>{guest.arrived}</Text>
                <Text style={[styles.cell, styles.soft, { width: COLUMNS.notes }]}>
                  {guest.notes || ""}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.footer} fixed>
          <Text>{labels.generatedOn}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              labels.page
                .replace("{page}", String(pageNumber))
                .replace("{total}", String(totalPages))
            }
          />
        </View>
      </Page>
    </Document>
  );
}
