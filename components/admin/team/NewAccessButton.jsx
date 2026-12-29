"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";

import AccessDialog from "@/components/admin/team/AccessDialog";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/Context";

/** Bouton « Créer un accès », en tête de la page de l'équipe. */
export default function NewAccessButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button size="lg" onClick={() => setOpen(true)}>
        <UserPlus aria-hidden="true" />
        {t("portal.access.new")}
      </Button>
      <AccessDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
