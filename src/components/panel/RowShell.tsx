"use client";

import type { ReactNode } from "react";
import { cardClass, dangerButton, iconButton } from "@/components/panel/ui";

/** Fila de la lista del editor: número, título, controles de orden y borrado. */
export default function RowShell({
  title,
  index,
  total,
  onMove,
  onRemove,
  children,
  aside,
}: {
  title: string;
  index: number;
  total: number;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
  children: ReactNode;
  /** Contenido opcional a la derecha de los campos (por ejemplo, una vista previa). */
  aside?: ReactNode;
}) {
  return (
    <li className={`${cardClass} min-w-0`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-piel-navy/10 pb-4">
        <div className="flex min-w-0 flex-1 basis-40 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-piel-navy text-xs font-bold text-white tabular-nums">
            {index + 1}
          </span>
          <p className="truncate font-semibold text-piel-navy">
            {title || <em className="font-normal text-piel-text/40">Sin título</em>}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" className={iconButton} onClick={() => onMove(index, index - 1)} disabled={index === 0} aria-label="Subir">
            ↑
          </button>
          <button type="button" className={iconButton} onClick={() => onMove(index, index + 1)} disabled={index === total - 1} aria-label="Bajar">
            ↓
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`¿Eliminar "${title || "este elemento"}"? No se puede deshacer.`)) onRemove(index);
            }}
            className={dangerButton}
          >
            Eliminar
          </button>
        </div>
      </div>
      {aside ? (
        <div className="mt-5 grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="grid min-w-0 content-start gap-4">{children}</div>
          <div>{aside}</div>
        </div>
      ) : (
        <div className="mt-5 grid min-w-0 gap-4">{children}</div>
      )}
    </li>
  );
}
