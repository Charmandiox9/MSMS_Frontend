import type { Ref } from "react";
import FormField from "@/components/ui/FormField";
import { Input, Select, Textarea } from "@/components/ui/FormControls";

export function TextField({
  id,
  label,
  value,
  onChange,
  required = false,
  type = "text",
  autoComplete = "off",
  maxLength,
  pattern,
  inputMode,
  help,
  error,
  optionalLabel,
  onBlur,
  inputRef,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  type?: "text" | "email" | "tel" | "date";
  autoComplete?: string;
  maxLength?: number;
  pattern?: string;
  inputMode?: "text" | "email" | "tel" | "numeric" | "decimal";
  help?: string;
  error?: string | null;
  optionalLabel: string;
  onBlur?: (input: HTMLInputElement) => void;
  inputRef?: Ref<HTMLInputElement>;
}) {
  return (
    <FormField
      id={id}
      label={required ? <>{label} <span aria-hidden="true" className="text-danger">*</span></> : label}
      description={help}
      error={error}
      optionalLabel={required ? undefined : optionalLabel}
    >
      {(attributes) => (
        <Input
          {...attributes}
          name={id}
          ref={inputRef}
          type={type}
          autoComplete={autoComplete}
          maxLength={maxLength}
          pattern={pattern}
          inputMode={inputMode}
          required={required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => onBlur?.(event.currentTarget)}
        />
      )}
    </FormField>
  );
}

export function TextAreaField({
  id,
  label,
  value,
  onChange,
  maxLength,
  help,
  optionalLabel,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  help: string;
  optionalLabel: string;
}) {
  return (
    <FormField id={id} label={label} description={help} optionalLabel={optionalLabel}>
      {(attributes) => (
        <Textarea
          {...attributes}
          name={id}
          rows={4}
          maxLength={maxLength}
          value={value}
          className="min-h-28"
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FormField>
  );
}

export function SelectField<T extends string>({
  id,
  label,
  value,
  options,
  translate,
  onChange,
  optionalLabel,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly T[];
  translate: (value: T) => string;
  onChange: (value: T) => void;
  optionalLabel?: string;
}) {
  return (
    <FormField id={id} label={label} optionalLabel={optionalLabel}>
      {(attributes) => (
        <Select
          {...attributes}
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {translate(option)}
            </option>
          ))}
        </Select>
      )}
    </FormField>
  );
}
