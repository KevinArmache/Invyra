"use client";

import Link from "next/link";
import { CopyPlus, EllipsisVertical, Mail, Pencil, Star, StarOff, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/lib/i18n/Context";
import { isPublished } from "@/lib/templates/gallery";

/**
 * Actions sur un modèle de la galerie, selon les droits. Rien ne s'affiche
 * s'il n'en reste aucune.
 */
export default function TemplateMenu({
  template,
  medium,
  can,
  disabled,
  onDuplicate,
  onFeature,
  onDelete,
}) {
  const { t } = useTranslation();
  const l = (key) => t(`portal.templates.list.${key}`);
  const canManage = can["template.manage"];
  // L'annonce porte sur une invitation en ligne que tout le monde peut ouvrir.
  const canAnnounce = can["campaign.send"] && medium === "digital" && isPublished(template);
  if (!canManage && !canAnnounce) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={disabled}
          aria-label={l("actions_for").replace("{name}", template.name)}
        >
          <EllipsisVertical aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canManage && (
          <>
            <DropdownMenuItem asChild>
              <Link href={`/dashboard/templates/${template.id}`}>
                <Pencil aria-hidden="true" />
                {l("edit_btn")}
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onDuplicate(template)}>
              <CopyPlus aria-hidden="true" />
              {l("duplicate_btn")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onFeature(template)}>
              {template.featured ? <StarOff aria-hidden="true" /> : <Star aria-hidden="true" />}
              {l(template.featured ? "unfeature_btn" : "feature_btn")}
            </DropdownMenuItem>
          </>
        )}
        {canAnnounce && (
          <DropdownMenuItem asChild>
            <Link href={`/admin/emails/new?template=${template.id}`}>
              <Mail aria-hidden="true" />
              {l("announce_btn")}
            </Link>
          </DropdownMenuItem>
        )}
        {canManage && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => onDelete(template)}>
              <Trash2 aria-hidden="true" />
              {l("delete_btn")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
