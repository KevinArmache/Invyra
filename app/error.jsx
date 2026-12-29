"use client";

import { useEffect } from "react";
import { RotateCw } from "lucide-react";

import ClosedDoor from "@/components/site/ClosedDoor";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Une page qui n'a pas pu se dessiner, presque toujours parce que la base n'a
 * pas répondu. `retry` la redemande au serveur. L'espace connecté a la sienne,
 * dans son menu (app/dashboard/error.jsx), tant que ce menu a pu s'afficher.
 */
export default function PageError({ error, retry }) {
  const { t } = useTranslation();

  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <ClosedDoor title={t("common.unavailable_title")} text={t("common.error_desc")}>
      <Button size="lg" onClick={() => retry()} className="max-sm:w-full">
        <RotateCw aria-hidden="true" />
        {t("common.retry")}
      </Button>
    </ClosedDoor>
  );
}
