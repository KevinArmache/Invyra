"use client";

import { CircleAlert, CircleCheck, Info, Loader2, TriangleAlert } from "lucide-react";
import { Toaster as Sonner } from "sonner";

/**
 * Notifications : un billet de nuit glissé en haut de l'écran, avec l'icône de
 * son état. En haut, pour ne jamais couvrir la barre de navigation du
 * téléphone.
 */
const Toaster = (props) => (
  <Sonner
    theme="dark"
    position="top-center"
    closeButton
    gap={10}
    icons={{
      success: <CircleCheck className="size-4.5 text-positive" />,
      error: <CircleAlert className="size-4.5 text-negative" />,
      warning: <TriangleAlert className="size-4.5 text-caution" />,
      info: <Info className="size-4.5 text-info" />,
      loading: <Loader2 className="size-4.5 animate-spin text-flame" />,
    }}
    style={{
      "--normal-bg": "var(--ink-800)",
      "--normal-text": "var(--ink-50)",
      "--normal-border": "var(--ink-600)",
      "--border-radius": "4px",
      fontFamily: "inherit",
    }}
    toastOptions={{
      classNames: {
        toast: "shadow-elevation-2!",
        title: "text-sm font-medium",
        description: "text-ink-300! whitespace-pre-line",
        actionButton: "bg-flame! text-ink-900! font-semibold!",
        cancelButton: "bg-ink-700! text-ink-100!",
        closeButton: "bg-ink-800! border-ink-600! text-ink-300! hover:text-ink-50!",
      },
    }}
    {...props}
  />
);

export { Toaster };
