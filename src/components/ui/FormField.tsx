import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

type FieldAttributes = {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
};

type FormFieldProps = {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  error?: ReactNode;
  optionalLabel?: string;
  className?: string;
  children: (attributes: FieldAttributes) => ReactNode;
};

export default function FormField({
  id,
  label,
  description,
  error,
  optionalLabel,
  className,
  children,
}: FormFieldProps) {
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={twMerge("min-w-0 space-y-2", className)}>
      <label htmlFor={id} className="block text-sm font-semibold text-foreground">
        {label}
        {optionalLabel && (
          <span className="font-normal text-muted-foreground"> ({optionalLabel})</span>
        )}
      </label>
      {children({
        id,
        "aria-describedby": [descriptionId, errorId].filter(Boolean).join(" ") || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {description && (
        <p id={descriptionId} className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
