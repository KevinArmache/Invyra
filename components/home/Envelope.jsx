import Link from "next/link";

import Scene from "@/components/home/Scene";
import { GuestNameField } from "@/components/home/guest";
import { Button } from "@/components/ui/button";

/** Première scène : une enveloppe cachetée, et le prénom que l'on y écrit. */
export default function Envelope({ t }) {
  const c = (key) => t(`home.envelope.${key}`);
  return (
    <Scene
      id="envelope"
      className="justify-between upright:pt-20 upright:pb-7 wide:justify-center wide:pt-28 wide:pb-14"
    >
      <div className="wide:max-w-[min(44rem,48%)]">
        <h1 id="envelope-title" className="display-hero text-ink-50">
          {c("title")}
        </h1>
        <p className="mt-5 max-w-[31rem] text-base wide:max-w-[min(31rem,36vw)] leading-relaxed text-pretty text-ink-100 sm:mt-7 sm:text-lg">
          {c("text")}
        </p>
      </div>

      <div className="mt-8 wide:mt-10 wide:max-w-[min(27rem,36vw)]">
        <GuestNameField label={c("name_label")} placeholder={c("name_placeholder")} />
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4 wide:mt-8">
          <Button asChild size="lg" className="max-sm:w-full">
            <Link href="#request">{c("request")}</Link>
          </Button>
          <Link href="#opening" className="link py-1 text-[0.9375rem] font-medium max-sm:hidden">
            {c("open")}
          </Link>
        </div>
      </div>
    </Scene>
  );
}
