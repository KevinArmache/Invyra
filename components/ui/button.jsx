import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * L'action principale est une plaque allumée, aux coins rentrants des cartons
 * gravés (`plate`). Une seule par écran, si possible : c'est elle qui dit où
 * regarder. Les autres sont gravées au filet, ou en simple texte.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 text-sm font-semibold whitespace-nowrap select-none transition-[background-color,border-color,color,translate] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "plate bg-primary text-primary-foreground hover:bg-primary-hover",
        outline:
          "plate border border-metal/70 text-ink-50 hover:border-flame hover:text-flame",
        secondary: "plate bg-secondary text-secondary-foreground hover:bg-ink-700",
        ghost: "rounded-md font-medium text-ink-300 hover:bg-accent hover:text-ink-50",
        destructive:
          "plate border border-destructive/60 text-destructive hover:border-destructive hover:bg-destructive hover:text-destructive-foreground",
        link: "link font-medium",
      },
      size: {
        default: "h-10 px-5 has-[>svg]:px-4",
        sm: "h-9 gap-1.5 px-3.5 text-[0.8125rem] has-[>svg]:px-3",
        lg: "h-13 px-8 text-base has-[>svg]:px-6",
        icon: "size-10",
        "icon-sm": "size-9",
        "icon-lg": "size-12",
      },
    },
    compoundVariants: [{ variant: "link", class: "h-auto px-0 has-[>svg]:px-0" }],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({ className, variant, size, asChild = false, ...props }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
