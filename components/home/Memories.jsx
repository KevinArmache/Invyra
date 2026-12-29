import Scene, { SceneText } from "@/components/home/Scene";
import { NamedText } from "@/components/home/guest";

/** Sixième scène : les photos et les mots laissés par les invités. */
export default function Memories({ t }) {
  const c = (key) => t(`home.memories.${key}`);
  return (
    <Scene id="memories" className="wide:justify-center">
      <div className="wide:max-w-[min(31rem,38%)]">
        <SceneText id="memories" title={c("title")}>
          {c("text")}
        </SceneText>
        <ul className="mt-6 grid gap-4 wide:mt-9">
          {c("notes").map(({ text, from }, index) => (
            <li
              key={text}
              className={`border-l border-metal pl-4 ${index > 0 ? "upright:hidden" : ""}`}
            >
              <blockquote className="font-display text-2xl leading-snug text-ink-50">{text}</blockquote>
              <p className="mt-1 text-sm text-ink-300">
                <NamedText text={from} />
              </p>
            </li>
          ))}
        </ul>
      </div>
    </Scene>
  );
}
