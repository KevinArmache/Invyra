import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import { PALETTE } from "@/lib/brand/palette";
import Lotus from "@/lib/pdf/Lotus";

/**
 * Billet d'entrée d'un invité au format PDF, à garder sur son téléphone ou à
 * imprimer, généré par app/invite/[token]/ticket/pdf/route.js.
 *
 * Le même objet que sur la page du billet : ivoire, double filet, nom à la
 * plume. Le QR code reste sombre sur blanc, ce que les scanners lisent le
 * mieux. Les textes arrivent déjà traduits dans `labels`.
 */

/** Largeur et hauteur d'un A6, en points. */
const A6 = { width: 297.64, height: 419.53 };

const stylesFor = (fonts) =>
  StyleSheet.create({
    page: {
      padding: 9,
      backgroundColor: PALETTE.ivory,
      fontFamily: fonts.text,
      fontSize: 8.5,
      color: PALETTE.paperInk,
    },
    // Au moins un A6 ; un très long titre allonge la page plutôt que d'en
    // ouvrir une seconde.
    frame: {
      minHeight: A6.height - 18,
      padding: 2.5,
      borderWidth: 0.8,
      borderColor: PALETTE.metal,
    },
    inner: {
      flexGrow: 1,
      paddingTop: 14,
      paddingBottom: 14,
      borderWidth: 0.5,
      borderColor: PALETTE.paperLine,
    },
    kind: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
    },
    kindText: { marginLeft: 5, fontSize: 8, color: PALETTE.paperSoft },
    title: {
      marginTop: 7,
      paddingHorizontal: 18,
      textAlign: "center",
      fontFamily: fonts.title,
      fontSize: 23,
      lineHeight: 1.05,
    },
    guest: {
      marginTop: 7,
      paddingHorizontal: 14,
      textAlign: "center",
      fontFamily: fonts.script,
      lineHeight: 1.15,
    },
    qrBox: { alignSelf: "center", marginTop: 8, padding: 4, backgroundColor: "#ffffff" },
    qr: { width: 126, height: 126 },
    code: {
      marginTop: 8,
      textAlign: "center",
      fontFamily: fonts.code,
      fontSize: 10.5,
      letterSpacing: 1.6,
    },
    pass: { marginTop: 3, textAlign: "center", fontSize: 8.5, color: PALETTE.paperSoft },
    perforation: {
      marginTop: 13,
      borderTopWidth: 1,
      borderTopColor: PALETTE.paperLine,
      borderStyle: "dashed",
    },
    details: { marginTop: 11, paddingHorizontal: 18, rowGap: 7 },
    detail: { flexDirection: "row" },
    detailLabel: { width: 46, fontSize: 7.5, lineHeight: 1.45, color: PALETTE.paperSoft },
    detailValue: { flex: 1, fontSize: 8.5, lineHeight: 1.35 },
    footer: {
      marginTop: "auto",
      paddingTop: 12,
      paddingHorizontal: 18,
      textAlign: "center",
      fontSize: 7,
      lineHeight: 1.4,
      color: PALETTE.paperSoft,
    },
  });

/**
 * @param {object} props
 * @param {{ title: string, when?: string, location?: string, contactPhone?: string }} props.event
 * @param {{ name: string, pass: string, code: string }} props.guest
 * @param {Buffer} props.qr      PNG du QR code
 * @param {object} props.fonts   familles rendues par pdfFonts()
 * @param {object} props.labels  textes traduits
 * @param {string} props.locale
 */
export default function TicketDocument({ event, guest, qr, fonts, labels, locale }) {
  const styles = stylesFor(fonts);
  const details = [
    event.when && [labels.when, event.when],
    event.location && [labels.where, event.location],
    event.contactPhone && [labels.contact, event.contactPhone],
  ].filter(Boolean);

  return (
    <Document
      title={`${labels.title} · ${event.title}`}
      author="Invyra"
      creator="Invyra"
      producer="Invyra"
      language={locale}
    >
      <Page size={{ width: A6.width }} style={styles.page}>
        <View style={styles.frame}>
          <View style={styles.inner}>
            <View style={styles.kind}>
              <Lotus width={15} color={PALETTE.metal} />
              <Text style={styles.kindText}>{labels.title}</Text>
            </View>
            <Text style={styles.title}>{event.title}</Text>
            {/* Un nom long s'écrit plus petit, puis passe à la ligne. */}
            <Text
              style={[
                styles.guest,
                { fontSize: Math.max(17, Math.min(25, 560 / Math.max(1, guest.name.length))) },
              ]}
            >
              {guest.name}
            </Text>
            <View style={styles.qrBox}>
              {/* eslint-disable-next-line jsx-a11y/alt-text -- composant PDF, pas une balise <img> */}
              <Image style={styles.qr} src={{ data: qr, format: "png" }} />
            </View>
            <Text style={styles.code}>{guest.code}</Text>
            <Text style={styles.pass}>{guest.pass}</Text>

            {details.length > 0 && (
              <>
                <View style={styles.perforation} />
                <View style={styles.details}>
                  {details.map(([label, value]) => (
                    <View key={label} style={styles.detail}>
                      <Text style={styles.detailLabel}>{label}</Text>
                      <Text style={styles.detailValue}>{value}</Text>
                    </View>
                  ))}
                </View>
              </>
            )}

            <Text style={styles.footer}>{labels.footer}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
