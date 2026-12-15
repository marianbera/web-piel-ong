"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { secondaryButton } from "@/components/panel/ui";

const hora = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit" });

/**
 * Vuelve a leer los datos de la base sin recargar la página: `router.refresh()`
 * rehace solo la parte del servidor, así los filtros, el orden y la página de
 * las tablas quedan como estaban.
 */
export default function RecargarDatos() {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();
  const [actualizado, setActualizado] = useState<Date | null>(null);

  // La hora se toma en el navegador (en el servidor daría otra zona horaria): al
  // montar y cada vez que termina una recarga.
  useEffect(() => {
    if (!pendiente) setActualizado(new Date());
  }, [pendiente]);

  const recargar = () => startTransition(() => router.refresh());

  return (
    <div className="flex items-center gap-3">
      {actualizado && (
        <span className="text-xs text-piel-text/55" aria-live="polite">
          {pendiente ? "Actualizando…" : `Actualizado ${hora.format(actualizado)}`}
        </span>
      )}
      <button type="button" onClick={recargar} disabled={pendiente} className={`${secondaryButton} disabled:opacity-60`}>
        <svg
          viewBox="0 0 24 24"
          className={`h-4 w-4 ${pendiente ? "animate-spin" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M20 12a8 8 0 11-2.34-5.66M20 4v4h-4" />
        </svg>
        {pendiente ? "Recargando…" : "Recargar datos"}
      </button>
    </div>
  );
}
