"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/download";
import { useTranslation } from "@/lib/i18n/Context";

/** Télécharge le répertoire en CSV, limité à la recherche en cours. */
export default function ExportContactsButton({ query = "" }) {
  const { t } = useTranslation();
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    setExporting(true);
    try {
      const search = query ? `?${new URLSearchParams({ q: query })}` : "";
      // Session expirée : la route redirige vers la connexion. Sans
      // `redirect: "error"`, cette page serait enregistrée comme un CSV.
      await downloadFile(`/admin/contacts/export${search}`, "contacts.csv", {
        redirect: "error",
      });
    } catch {
      toast.error(t("portal.admin.contacts_export_error"));
    } finally {
      setExporting(false);
    }
  }

  return (
    <Button variant="outline" onClick={handleExport} disabled={exporting}>
      {exporting ? <Loader2 className="animate-spin" /> : <Download />}
      {t("portal.admin.contacts_export")}
    </Button>
  );
}
