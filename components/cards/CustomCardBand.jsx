import { MessageCircle } from "lucide-react";

import RequestBand from "@/components/site/RequestBand";
import { whatsappLink } from "@/lib/site";

/** Une carte de visite sur mesure : le client envoie son logo ou sa charte. */
export default function CustomCardBand({ t }) {
  const c = (key) => t(`business_cards.custom.${key}`);
  return (
    <RequestBand id="custom-title" title={c("title")} text={c("desc")}>
      <a href={whatsappLink(c("message"))} target="_blank" rel="noopener noreferrer">
        <MessageCircle aria-hidden="true" />
        {c("cta")}
      </a>
    </RequestBand>
  );
}
