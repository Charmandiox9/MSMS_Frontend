import type { ComponentProps } from "react";
import { twMerge } from "tailwind-merge";

export const controlClass =
  "block min-h-11 w-full min-w-0 rounded-lg border border-control bg-background px-3 py-2 text-base font-normal text-foreground placeholder:text-muted-foreground enabled:hover:border-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-danger";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input {...props} className={twMerge(controlClass, className)} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select {...props} className={twMerge(controlClass, className)} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      {...props}
      className={twMerge(controlClass, "resize-y", className)}
    />
  );
}
