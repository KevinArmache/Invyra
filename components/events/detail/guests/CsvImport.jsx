"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import { addGuests } from "@/app/actions/guest";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/useAction";
import { parseGuestRows, readGuestFile } from "@/lib/guests/csv";
import { useTranslation } from "@/lib/i18n/Context";
import { refusalText } from "@/lib/refusal";

const EXAMPLE = `Marie Kabongo,marie@exemple.com,+243812345678,2
Jean Ilunga,jean@exemple.com
Sophie Mbuyi,sophie@exemple.com,+243998765432`;

/** Lignes envoyées par appel : la même limite que l'action addGuests. */
const BATCH = 50;

/**
 * Import d'une liste : un fichier CSV, ou des lignes collées depuis un
 * tableur. La lecture se vérifie à mesure de la saisie ; les lignes refusées
 * par le serveur (déjà sur la liste…) restent affichées avec leur raison.
 *
 * Rien ne se perd : après l'import, la zone garde les lignes illisibles, à
 * corriger, et la fin de la liste si le réseau a coupé en route.
 */
export default function CsvImport({ eventId }) {
  const { t } = useTranslation();
  const c = (key) => t(`portal.events.csv.${key}`);
  const router = useRouter();
  const act = useAction(c("interrupted"));
  const fileInput = useRef(null);
  const [text, setText] = useState("");
  const [done, setDone] = useState(null);
  const [refused, setRefused] = useState([]);

  const { guests, errors } = parseGuestRows(text);
  const [hintStart, hintEnd] = c("hint").split("{format}");
  const isImporting = done !== null;

  async function handleFile(event) {
    const file = event.target.files?.[0];
    // Permet de choisir à nouveau le même fichier après une correction.
    event.target.value = "";
    if (!file) return;
    setText(await readGuestFile(file));
    setRefused([]);
  }

  async function handleImport() {
    setRefused([]);
    setDone(0);
    let sent = 0;
    let added = 0;
    const failures = [];
    while (sent < guests.length) {
      const batch = guests.slice(sent, sent + BATCH);
      const result = await act(() => addGuests(eventId, batch));
      if (!result) break;
      sent += batch.length;
      added += result.added;
      failures.push(...result.refused);
      setDone(sent);
    }
    setDone(null);
    setRefused(failures);
    if (added === 0) return;
    // Interrompu, l'import a déjà son message : celui-ci le cacherait.
    if (sent === guests.length) toast.success(c("added").replace("{count}", String(added)));
    const left = [...guests.slice(sent), ...errors].sort((a, b) => a.line - b.line);
    setText(left.map(({ row }) => row).join("\n"));
    router.refresh();
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm leading-relaxed text-ink-300">
        {hintStart}
        <code className="font-mono text-[0.8125rem] text-ink-50">{c("format")}</code>
        {hintEnd}
      </p>

      <input
        ref={fileInput}
        type="file"
        accept=".csv,text/csv,text/plain"
        onChange={handleFile}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => fileInput.current?.click()}
        disabled={isImporting}
        className="justify-self-start"
      >
        <FileUp aria-hidden="true" />
        {c("choose_file")}
      </Button>

      <Textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={EXAMPLE}
        rows={6}
        aria-label={c("content_label")}
        disabled={isImporting}
        className="max-h-72 font-mono text-[0.8125rem] md:text-[0.8125rem]"
      />

      {errors.length > 0 && (
        <ul className="grid max-h-40 gap-1.5 overflow-y-auto text-sm text-caution">
          {errors.map((error) => (
            <li key={error.line}>
              {c(error.key)
                .replace("{line}", String(error.line))
                .replace("{email}", error.email ?? "")}
            </li>
          ))}
        </ul>
      )}

      {refused.length > 0 && (
        <div role="status" className="border-l-2 border-caution pl-4 text-sm">
          <p className="font-medium text-ink-50">
            {c("refused").replace("{count}", String(refused.length))}
          </p>
          <ul className="mt-2 grid max-h-48 gap-1.5 overflow-y-auto text-ink-300">
            {refused.map((row, index) => (
              <li key={`${row.name}-${index}`}>
                {row.name} : {refusalText(row, t)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Button
        type="button"
        onClick={handleImport}
        disabled={guests.length === 0 || isImporting}
        className="justify-self-start"
      >
        {isImporting ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Upload aria-hidden="true" />
        )}
        <span aria-live="polite">
          {isImporting
            ? c("importing")
                .replace("{done}", String(done))
                .replace("{total}", String(guests.length))
            : c("import").replace("{count}", String(guests.length))}
        </span>
      </Button>
    </div>
  );
}
