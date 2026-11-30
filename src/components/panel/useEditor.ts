"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useUnsavedWarning } from "@/components/panel/unsaved";
import type { CollectionName } from "@/lib/admin/types";
import { validateCollection, type Problem } from "@/lib/admin/validate";

export type SaveState = "idle" | "saving" | "saved" | "error";

/** Reordena una lista moviendo un elemento de una posición a otra. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/** Espera al próximo render y lleva la vista (y el foco) a un registro. */
export function revealRow(id: string) {
  window.setTimeout(() => {
    const row = document.getElementById(`registro-${id}`);
    if (!row) return;
    row.scrollIntoView({ behavior: "smooth", block: "center" });
    row
      .querySelector<HTMLElement>("[aria-invalid=true], input:not([type=file]), textarea")
      ?.focus({ preventScroll: true });
  }, 120);
}

/**
 * Estado de un editor del panel: el borrador, si hay cambios sin guardar, los
 * problemas de cada campo, el "deshacer" de lo último que se quitó y el guardado.
 */
export function useEditor<T extends { id: string }>(collection: CollectionName, initial: T[]) {
  const [rows, setRowsState] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  // Los campos se marcan en rojo recién al intentar guardar, no mientras se completan.
  const [checked, setChecked] = useState(false);
  const [undo, setUndo] = useState<{ label: string; rows: T[] } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const dirty = useMemo(() => JSON.stringify(rows) !== JSON.stringify(saved), [rows, saved]);
  useUnsavedWarning(dirty);

  const problems = useMemo<Problem[]>(
    () => (checked ? validateCollection(collection, rows) : []),
    [checked, collection, rows]
  );

  const setRows = useCallback((change: (current: T[]) => T[]) => {
    setRowsState(change);
    setUndo(null);
    setState("idle");
    setError(null);
  }, []);

  /** Quita algo y deja a mano el "Deshacer", en vez de preguntar antes. */
  const removeWithUndo = useCallback(
    (label: string, change: (current: T[]) => T[]) => {
      setRows(change);
      setUndo({ label, rows });
    },
    [rows, setRows]
  );

  const undoRemove = useCallback(() => {
    if (undo) setRows(() => undo.rows);
  }, [undo, setRows]);

  const discard = useCallback(() => {
    if (!window.confirm("¿Descartar los cambios y volver a lo último que guardaste?")) return;
    setRows(() => saved);
    setChecked(false);
  }, [saved, setRows]);

  /** Guarda. Si hay campos por corregir, no guarda y devuelve el primer problema. */
  const save = useCallback(async (): Promise<Problem | null> => {
    const found = validateCollection(collection, rows);
    if (found.length > 0) {
      setChecked(true);
      setState("error");
      setError(
        found[0].id
          ? found.length === 1
            ? "Falta corregir 1 campo."
            : `Falta corregir ${found.length} campos.`
          : found[0].message
      );
      return found[0];
    }

    window.clearTimeout(timer.current);
    setState("saving");
    setError(null);
    setUndo(null);
    try {
      const response = await fetch("/api/panel/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection, data: rows }),
      });
      const json = await response.json().catch(() => ({}));
      if (response.status === 401) {
        throw new Error(
          "Se venció la sesión. Entrá de nuevo al panel en otra pestaña y volvé a tocar Guardar: tus cambios siguen acá."
        );
      }
      if (!response.ok) throw new Error(json.error ?? "No se pudo guardar. Probá de nuevo.");
      setSaved(rows);
      setChecked(false);
      setState("saved");
      timer.current = window.setTimeout(() => setState("idle"), 5000);
    } catch (caught) {
      setError(
        caught instanceof TypeError
          ? "No hay conexión. Tus cambios siguen acá: probá de nuevo en un momento."
          : caught instanceof Error
            ? caught.message
            : "No se pudo guardar."
      );
      setState("error");
    }
    return null;
  }, [collection, rows]);

  const problemOf = useCallback(
    (id: string, key: string) =>
      problems.find((problem) => problem.id === id && problem.key === key)?.message,
    [problems]
  );

  const hasProblems = useCallback(
    (id: string) => problems.some((problem) => problem.id === id),
    [problems]
  );

  return {
    rows,
    setRows,
    dirty,
    state,
    error,
    save,
    discard,
    undo,
    removeWithUndo,
    undoRemove,
    problemOf,
    hasProblems,
  };
}
