"use client";

import { useEffect } from "react";

/** ¿Hay cambios sin guardar en el editor abierto? Lo consultan el menú y "Cerrar sesión". */
let pending = false;

const QUESTION = "Tenés cambios sin guardar. Si salís ahora, se pierden. ¿Salir igual?";

/** `true` si se puede salir: no hay nada pendiente o la persona confirmó. */
export function confirmLeave() {
  return !pending || window.confirm(QUESTION);
}

/**
 * Avisa antes de perder cambios: al cerrar o recargar la pestaña y al tocar cualquier
 * link interno (Next navega sin recargar, así que `beforeunload` no alcanza).
 */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    pending = dirty;
    if (!dirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      if (!confirmLeave()) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    // En captura: corre antes que el click de next/link.
    document.addEventListener("click", onClick, true);
    return () => {
      pending = false;
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}
