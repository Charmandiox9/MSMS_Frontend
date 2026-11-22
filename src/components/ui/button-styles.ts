import { twMerge } from "tailwind-merge";

const variants = {
  primary: "border-transparent bg-primary text-primary-foreground not-disabled:hover:opacity-90 not-disabled:active:opacity-80",
  secondary: "border-control bg-card text-foreground not-disabled:hover:bg-muted not-disabled:active:bg-selection",
  tertiary: "border-transparent text-foreground not-disabled:hover:bg-muted not-disabled:active:bg-selection",
  danger: "border-transparent bg-danger text-destructive-foreground not-disabled:hover:opacity-90 not-disabled:active:opacity-80",
} as const;

const sizes = {
  default: "px-4 py-2",
  icon: "shrink-0 p-2",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export function buttonStyles(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "default",
  className?: string,
) {
  return twMerge(
    "inline-flex min-h-11 min-w-11 max-w-full items-center justify-center gap-2 rounded-lg border text-center text-sm font-semibold wrap-anywhere transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none [&>svg]:size-4 [&>svg]:shrink-0",
    variants[variant],
    sizes[size],
    className,
  );
}
