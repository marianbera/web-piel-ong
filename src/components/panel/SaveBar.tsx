"use client";

import type { SaveState } from "@/components/panel/usePanelSave";
import { primaryButton } from "@/components/panel/ui";

/** Barra flotante de guardado, compartida por todos los editores del panel. */
export default function SaveBar({
  state,
  error,
  onSave,
  count,
  noun,
  nounPlural,
}: {
  state: SaveState;
  error: string | null;
  onSave: () => void;
  count: number;
  noun: string;
  /** Plural, si no es el singular + "s" (por ejemplo, "diapositivas"). */
  nounPlural?: string;
}) {
  return (
    <div className="sticky bottom-4 z-20 mt-8">
      <div className="glass-strong flex flex-wrap items-center justify-between gap-3 rounded-full py-2.5 pl-6 pr-2.5">
        <p className="text-sm text-piel-text/70" aria-live="polite">
          <span className="font-semibold tabular-nums text-piel-navy">{count}</span>{" "}
          {count === 1 ? noun : (nounPlural ?? `${noun}s`)}
          {state === "saved" && (
            <span className="ml-3 inline-flex items-center gap-1.5 rounded-full bg-green-100/80 px-2.5 py-1 text-xs font-semibold text-green-800">
              ✓ Cambios guardados y publicados
            </span>
          )}
          {state === "error" && error && (
            <span className="ml-3 font-semibold text-piel-burgundy">{error}</span>
          )}
        </p>
        <button type="button" onClick={onSave} disabled={state === "saving"} className={primaryButton}>
          {state === "saving" ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </div>
  );
}
