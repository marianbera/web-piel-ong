"use client";

import { primaryButton } from "@/components/panel/fields";
import type { SaveState } from "@/components/panel/useEditor";
import { AlertIcon, CheckIcon, ExternalIcon } from "@/components/ui/icons";

/**
 * Barra de guardado, siempre a la vista. Dice en todo momento en qué estado está lo
 * que se editó: guardado, sin guardar, guardando o con algo por corregir.
 */
export default function SaveBar({
  state,
  error,
  dirty,
  summary,
  publicPath,
  undo,
  onUndo,
  onDiscard,
  onSave,
}: {
  state: SaveState;
  error: string | null;
  dirty: boolean;
  /** Qué hay en la lista ("22 profesionales"), cuando no hay nada que avisar. */
  summary: string;
  publicPath: string;
  undo: { label: string } | null;
  onUndo: () => void;
  onDiscard: () => void;
  onSave: () => void;
}) {
  return (
    <div className="sticky bottom-4 z-20 mt-8">
      {undo && (
        <div
          role="status"
          className="mb-3 flex items-center justify-between gap-4 rounded-full bg-piel-navy py-2 pl-6 pr-2 text-sm text-white shadow-xl"
        >
          <span className="truncate">{undo.label}</span>
          <button
            type="button"
            onClick={onUndo}
            className="shrink-0 rounded-full bg-white/15 px-4 py-1.5 font-semibold transition hover:bg-white hover:text-piel-navy"
          >
            Deshacer
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white/95 px-5 py-3.5 shadow-xl ring-1 ring-piel-navy/10 backdrop-blur">
        <div aria-live="polite" className="min-w-0 flex-1 basis-32 text-sm sm:basis-60">
          {state === "error" && error ? (
            <p className="flex items-start gap-2 font-medium text-piel-burgundy">
              <AlertIcon aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </p>
          ) : state === "saved" && !dirty ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold text-piel-navy">
              <span className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-piel-blue text-white">
                  <CheckIcon aria-hidden className="h-3.5 w-3.5" />
                </span>
                Listo, ya está publicado
              </span>
              <a
                href={publicPath}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1 text-piel-blue hover:underline"
              >
                Ver en el sitio
                <ExternalIcon aria-hidden className="h-3.5 w-3.5" />
              </a>
            </p>
          ) : dirty ? (
            <p className="flex items-center gap-2 font-semibold text-piel-navy">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-piel-burgundy" />
              Tenés cambios sin guardar
            </p>
          ) : (
            <p className="text-piel-text/60">{summary}</p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          {dirty && state !== "saving" && (
            <button
              type="button"
              onClick={onDiscard}
              className="rounded-full px-4 py-2.5 text-sm font-semibold text-piel-text/60 transition hover:text-piel-navy"
            >
              Descartar
            </button>
          )}
          <button
            type="button"
            onClick={onSave}
            disabled={!dirty || state === "saving"}
            className={primaryButton}
          >
            {state === "saving" ? "Publicando…" : "Guardar y publicar"}
          </button>
        </div>
      </div>
    </div>
  );
}
