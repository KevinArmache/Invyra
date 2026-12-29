"use client";

import { useState } from "react";
import { Loader2, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Redemande la page au serveur, et le montre pendant l'attente. */
export default function ReloadButton({ children, ...props }) {
  const [reloading, setReloading] = useState(false);
  const Icon = reloading ? Loader2 : RotateCw;

  return (
    <Button
      type="button"
      disabled={reloading}
      onClick={() => {
        setReloading(true);
        window.location.reload();
      }}
      {...props}
    >
      <Icon className={reloading ? "animate-spin" : ""} aria-hidden="true" />
      {children}
    </Button>
  );
}
