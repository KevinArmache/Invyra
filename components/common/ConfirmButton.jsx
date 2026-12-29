"use client";

import { useState } from "react";
import { Slot } from "@radix-ui/react-slot";

import ConfirmDialog from "@/components/common/ConfirmDialog";

/**
 * Un bouton dont l'effet ne se rattrape pas : il ouvre une demande de
 * confirmation. Les autres propriétés sont celles de ConfirmDialog.
 *
 * @param {React.ReactElement} props.children  le bouton
 */
export default function ConfirmButton({ children, ...dialog }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Slot aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {children}
      </Slot>
      <ConfirmDialog open={open} onClose={() => setOpen(false)} {...dialog} />
    </>
  );
}
