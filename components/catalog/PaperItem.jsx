import PaperFan from "@/components/stationery/PaperFan";
import { SAMPLE_CARD_EVENT } from "@/lib/cards/sample";
import { samplePrintEvent } from "@/lib/print/sample";

/**
 * Une carte du catalogue, posée sur la table : son recto et une autre face, en
 * éventail. Sert aux invitations papier et aux cartes de visite.
 *
 * @param {string} [props.qr]  SVG du code d'exemple
 */
export default function PaperItem({ template, medium, qr }) {
  return (
    <div className="relative aspect-4/3">
      <PaperFan
        config={template.config}
        event={medium === "card" ? SAMPLE_CARD_EVENT : samplePrintEvent(template.category)}
        qr={qr}
        paper={template.config.paper}
      />
    </div>
  );
}
