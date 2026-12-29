"use client";

import Link from "next/link";
import { EllipsisVertical, Eye, Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/lib/i18n/Context";

/**
 * Actions d'un événement dans la liste, selon les droits. Rien ne s'affiche
 * s'il n'en reste aucune.
 */
export default function EventMenu({ event, can, onPreview, onDelete, className = "" }) {
  const { t } = useTranslation();
  if (!onPreview && !can["event.edit"] && !can["event.delete"]) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className={className}
          aria-label={t("portal.events.list.actions_for").replace("{title}", event.title)}
        >
          <EllipsisVertical aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {onPreview && (
          <DropdownMenuItem onSelect={() => onPreview(event)}>
            <Eye aria-hidden="true" />
            {t("portal.events.list.preview_btn")}
          </DropdownMenuItem>
        )}
        {can["event.edit"] && (
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/events/${event.id}/edit`}>
              <Pencil aria-hidden="true" />
              {t("portal.events.list.edit_btn")}
            </Link>
          </DropdownMenuItem>
        )}
        {can["event.delete"] && (
          <DropdownMenuItem variant="destructive" onSelect={() => onDelete(event)}>
            <Trash2 aria-hidden="true" />
            {t("portal.events.list.delete_btn")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
