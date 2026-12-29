"use client";

import { useGuestName } from "@/components/home/guest";
import WrittenName from "@/components/site/WrittenName";

/** Le prénom du visiteur, sur la photo de l'enveloppe. */
export default function EnvelopeName() {
  const name = useGuestName();
  return (
    <>
      <WrittenName name={name} frame="wide" className="upright:hidden" />
      <WrittenName name={name} frame="upright" className="wide:hidden" />
    </>
  );
}
