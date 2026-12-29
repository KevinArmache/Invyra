"use client";

import { Code2, SlidersHorizontal } from "lucide-react";

import ConfirmButton from "@/components/common/ConfirmButton";
import OpeningFields from "@/components/editor/OpeningFields";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Écran d'ouverture, dans l'éditeur de code : ses réglages, et le passage de
 * l'ouverture standard à une ouverture écrite en code, ou l'inverse. Écrite en
 * code, elle n'utilise plus que le monogramme.
 */
export default function OpeningSettings({ value, onChange, inCode, onWriteCode, onUseStandard }) {
  const { t } = useTranslation();
  const c = (key) => t(`portal.editor.code.${key}`);

  return (
    <div className="surface shrink-0 space-y-5 p-4 text-sm sm:p-5">
      {inCode ? (
        <>
          <p className="text-xs leading-relaxed text-ink-300">{c("opening_code_hint")}</p>
          <OpeningFields value={value} onChange={onChange} only={["monogram"]} />
          <ConfirmButton
            title={c("opening_standard_title")}
            description={c("opening_standard_desc")}
            confirmLabel={c("opening_standard_confirm")}
            onConfirm={onUseStandard}
          >
            <Button variant="outline" size="sm">
              <SlidersHorizontal aria-hidden="true" />
              {c("opening_standard_btn")}
            </Button>
          </ConfirmButton>
        </>
      ) : (
        <>
          <OpeningFields value={value} onChange={onChange} />
          <div className="flex flex-col items-start gap-3 border-t border-ink-700 pt-5">
            <p className="text-xs leading-relaxed text-ink-300">{c("opening_to_code_desc")}</p>
            <Button variant="outline" size="sm" onClick={onWriteCode}>
              <Code2 aria-hidden="true" />
              {c("opening_to_code_btn")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
