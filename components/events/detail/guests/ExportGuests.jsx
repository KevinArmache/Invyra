"use client";

import { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadFile } from "@/lib/download";
import { useTranslation } from "@/lib/i18n/Context";

/** Liste en PDF : tous les invités, ou seulement ceux qui viennent. */
export default function ExportGuests({ eventId, counts }) {
  const { t } = useTranslation();
  const e = (key) => t(`portal.events.details.guests.export.${key}`);
  const [exporting, setExporting] = useState(false);

  async function handleExport(search) {
    setExporting(true);
    try {
      await downloadFile(`/dashboard/events/${eventId}/guests/pdf${search}`, `${e("filename")}.pdf`);
    } catch {
      toast.error(e("error"));
    } finally {
      setExporting(false);
    }
  }

  const choices = [
    { key: "all", count: counts.total, search: "" },
    { key: "confirmed", count: counts.confirmed, search: "?status=confirmed" },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost" disabled={exporting}>
          {exporting ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <FileDown aria-hidden="true" />
          )}
          {exporting ? e("exporting") : e("button")}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {choices.map(({ key, count, search }) => (
          <DropdownMenuItem
            key={key}
            disabled={count === 0}
            onSelect={() => handleExport(search)}
          >
            {e(key)}
            <span data-numeric className="ml-auto text-ink-400">
              {count}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
