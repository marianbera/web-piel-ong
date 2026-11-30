import type { ReactNode } from "react";
import { AlertIcon } from "@/components/ui/icons";

/** Input del panel. `rounded-2xl`: el radio de los campos largos del sitio. */
export function inputClass(invalid = false) {
  return `w-full rounded-2xl border bg-white px-4 py-2.5 text-sm text-piel-navy outline-none transition placeholder:text-piel-text/40 focus:ring-2 ${
    invalid
      ? "border-piel-burgundy focus:border-piel-burgundy focus:ring-piel-burgundy/20"
      : "border-piel-navy/20 hover:border-piel-navy/40 focus:border-piel-navy focus:ring-piel-navy/20"
  }`;
}

/** Botones del panel: las mismas tres variantes del sistema de diseño. */
export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-full bg-piel-navy px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-piel-navy/90 disabled:cursor-not-allowed disabled:opacity-40";
export const outlineButton =
  "inline-flex items-center justify-center gap-2 rounded-full border-2 border-piel-navy px-6 py-2.5 text-sm font-semibold text-piel-navy transition hover:bg-piel-navy hover:text-white disabled:cursor-not-allowed disabled:opacity-40";
export const iconButton =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-piel-navy/60 transition hover:bg-piel-blue-soft/25 hover:text-piel-navy disabled:pointer-events-none disabled:opacity-25";
export const dangerIconButton =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-piel-burgundy/70 transition hover:bg-piel-burgundy/10 hover:text-piel-burgundy";

/** Campo con etiqueta, ayuda y mensaje de error. */
export function Field({
  label,
  help,
  error,
  optional,
  className = "",
  children,
}: {
  label: string;
  help?: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold text-piel-navy">
        {label}
        {optional && <span className="ml-1.5 font-normal text-piel-text/50">opcional</span>}
      </span>
      {children}
      <FieldNote help={help} error={error} />
    </label>
  );
}

/** Ayuda o error debajo de un campo. */
export function FieldNote({ help, error }: { help?: string; error?: string }) {
  if (error) {
    return (
      <span className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-piel-burgundy">
        <AlertIcon aria-hidden className="mt-px h-3.5 w-3.5 shrink-0" />
        {error}
      </span>
    );
  }
  return help ? <span className="mt-1.5 block text-xs text-piel-text/60">{help}</span> : null;
}

/** Opciones excluyentes como botones: más claro que un desplegable cuando son pocas. */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-piel-navy">{label}</legend>
      <div className="flex gap-1 rounded-2xl bg-piel-navy/5 p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition ${
              value === option.value
                ? "bg-white text-piel-navy shadow-sm"
                : "text-piel-text/60 hover:text-piel-navy"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Lista vacía: qué falta y con qué botón se resuelve. */
export function EmptyList({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-piel-navy/15 bg-white/60 px-6 py-12 text-center text-sm text-piel-text/65">
      {children}
    </div>
  );
}
