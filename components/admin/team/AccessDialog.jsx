"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import AccessForm from "@/components/admin/team/AccessForm";
import AccessResult from "@/components/admin/team/AccessResult";
import { Dialog, DialogContent } from "@/components/ui/dialog";

/**
 * Fenêtre d'accès de l'administrateur : crée le compte d'un éditeur, ou
 * redonne un accès à un compte existant (mot de passe oublié, lien expiré).
 *
 * @param {boolean} props.open
 * @param {(open: boolean) => void} props.onOpenChange
 * @param {object|null} [props.user]  compte existant ; absent pour en créer un
 */
export default function AccessDialog({ open, onOpenChange, user = null }) {
  const router = useRouter();
  const [access, setAccess] = useState(null);

  // Le texte reste celui du compte pendant que la fenêtre se referme.
  const [shown, setShown] = useState(user);
  if (open && shown !== user) setShown(user);

  function handleOpenChange(next) {
    onOpenChange(next);
    if (!next) setAccess(null);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        // Un clic à côté ne doit pas faire perdre un mot de passe qui ne
        // s'affiche qu'une fois.
        onInteractOutside={(event) => access && event.preventDefault()}
      >
        {access ? (
          <AccessResult access={access} onDone={() => handleOpenChange(false)} />
        ) : (
          <AccessForm
            user={shown}
            onAccess={(result) => {
              setAccess(result);
              // La liste derrière la fenêtre montre déjà le nouveau compte.
              router.refresh();
            }}
            onCancel={() => handleOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
