/** Classes communes aux dialogues et aux panneaux : le voile et le cadre. */

/** La salle s'assombrit. Pas de flou : il coûte cher sur un petit téléphone. */
export const overlayClasses =
  "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-ink-950/85 duration-200";

/** Un carton de nuit posé au centre de l'écran. */
export const dialogClasses =
  "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-2 plate-lg fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 gap-5 overflow-y-auto border border-metal/45 bg-ink-850 p-6 shadow-elevation-3 duration-200 outline-none sm:max-w-lg sm:p-8";

export const dialogTitleClasses = "display-4 pr-8 text-ink-50";

export const dialogTextClasses = "text-sm leading-relaxed text-ink-300";

export const closeClasses =
  "absolute inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-ink-400 transition-colors hover:bg-ink-800 hover:text-ink-50 [&_svg]:size-4.5";
