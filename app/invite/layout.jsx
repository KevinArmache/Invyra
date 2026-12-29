import Texts from "@/components/common/Texts";

/** Tout ce que l'invité ouvre depuis son lien : invitation, billet, itinéraire, souvenirs. */
export default function InviteLayout({ children }) {
  return <Texts names={["invite"]}>{children}</Texts>;
}
