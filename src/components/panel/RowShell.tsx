"use client";

import Image from "next/image";
import { Reorder, useDragControls } from "framer-motion";
import type { ReactNode } from "react";
import { dangerIconButton, iconButton } from "@/components/panel/fields";
import { ArrowUpIcon, ChevronDownIcon, GripIcon, ImageIcon, TrashIcon } from "@/components/ui/icons";
import type { ImageShape } from "@/lib/admin/schemas";
import { isAllowedImage } from "@/lib/admin/validate";

const THUMB: Record<ImageShape, string> = {
  circle: "h-12 w-12 rounded-full",
  square: "h-12 w-12 rounded-xl",
  wide: "h-14 w-24 rounded-xl",
  logo: "h-12 w-20 rounded-xl bg-white",
};

/** Miniatura de un registro. Sin imagen, muestra `fallback` (iniciales o un ícono). */
export function Thumb({
  src,
  shape,
  position,
  fallback,
  trusted = false,
}: {
  src?: string;
  /** La imagen no viene de un campo: la arma el código (miniatura de YouTube). */
  trusted?: boolean;
  shape: ImageShape;
  position?: string;
  fallback?: string;
}) {
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden ring-1 ring-piel-navy/10 ${THUMB[shape]}`}
    >
      {src && (trusted || isAllowedImage(src)) ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="96px"
          className={shape === "logo" ? "object-contain p-1.5" : "object-cover"}
          style={{ objectPosition: position ?? (shape === "circle" ? "50% 0%" : undefined) }}
        />
      ) : fallback ? (
        <span className="bg-piel-gradient-navy flex h-full w-full items-center justify-center text-sm font-semibold text-white/90">
          {fallback}
        </span>
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-piel-blue-soft/20">
          <ImageIcon aria-hidden className="h-5 w-5 text-piel-navy/30" />
        </span>
      )}
    </span>
  );
}

export interface RowShellProps {
  id: string;
  title: string;
  summary?: string;
  thumb?: ReactNode;
  /** Etiqueta corta a la derecha ("Video", "Sin foto"). */
  badge?: string;
  /** Tiene campos por corregir. */
  invalid?: boolean;
  open: boolean;
  onToggle: () => void;
  index: number;
  total: number;
  /** Con la lista filtrada no se reordena: el orden que se ve no es el real. */
  sortable?: boolean;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
  children: ReactNode;
}

/**
 * Fila de una lista del panel. Cerrada muestra lo justo para reconocerla; al tocarla
 * se abre el formulario. Se ordena arrastrando o con las flechas.
 */
export default function RowShell({
  id,
  title,
  summary,
  thumb,
  badge,
  invalid = false,
  open,
  onToggle,
  index,
  total,
  sortable = true,
  onMove,
  onRemove,
  children,
}: RowShellProps) {
  const controls = useDragControls();
  const name = title || "sin título";

  const actions = (
    <>
      {sortable && total > 1 && (
        <>
          <button
            type="button"
            className={iconButton}
            onClick={() => onMove(index, index - 1)}
            disabled={index === 0}
            aria-label={`Subir ${name}`}
            title="Subir"
          >
            <ArrowUpIcon aria-hidden className="h-4 w-4" />
          </button>
          <button
            type="button"
            className={iconButton}
            onClick={() => onMove(index, index + 1)}
            disabled={index === total - 1}
            aria-label={`Bajar ${name}`}
            title="Bajar"
          >
            <ArrowUpIcon aria-hidden className="h-4 w-4 rotate-180" />
          </button>
        </>
      )}
      <button
        type="button"
        className={dangerIconButton}
        onClick={onRemove}
        aria-label={`Quitar ${name}`}
        title="Quitar"
      >
        <TrashIcon aria-hidden className="h-[1.1rem] w-[1.1rem]" />
      </button>
    </>
  );

  return (
    <Reorder.Item
      value={id}
      id={`registro-${id}`}
      dragListener={false}
      dragControls={controls}
      layout="position"
      className={`relative min-w-0 scroll-mt-24 list-none rounded-3xl bg-white shadow-sm ring-1 transition-shadow ${
        invalid
          ? "ring-2 ring-piel-burgundy/50"
          : open
            ? "shadow-lg ring-piel-navy/15"
            : "ring-piel-navy/5 hover:shadow-md"
      }`}
    >
      <div className="flex items-center gap-1 p-2 sm:gap-2 sm:p-3">
        {sortable && total > 1 && (
          <span
            aria-hidden
            title="Arrastrá para ordenar"
            onPointerDown={(event) => controls.start(event)}
            className="flex h-10 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-piel-navy/25 transition hover:text-piel-navy active:cursor-grabbing"
          >
            <GripIcon className="h-5 w-5" />
          </span>
        )}

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-piel-navy/40"
        >
          {thumb}
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate font-semibold text-piel-navy">
                {title || <em className="font-normal text-piel-text/45">Sin título</em>}
              </span>
              {badge && (
                <span className="hidden shrink-0 rounded-full bg-piel-blue-soft/30 px-2.5 py-0.5 text-[0.68rem] font-semibold text-piel-navy sm:inline">
                  {badge}
                </span>
              )}
            </span>
            {invalid ? (
              <span className="block truncate text-sm font-medium text-piel-burgundy">
                Falta completar algo
              </span>
            ) : (
              summary && <span className="block truncate text-sm text-piel-text/60">{summary}</span>
            )}
          </span>
          <span
            className={`flex shrink-0 items-center gap-1.5 rounded-full p-2 text-sm font-semibold transition sm:px-4 ${
              open ? "bg-piel-navy text-white" : "bg-piel-blue-soft/25 text-piel-navy"
            }`}
          >
            <span className="sr-only sm:not-sr-only">{open ? "Cerrar" : "Editar"}</span>
            <ChevronDownIcon
              aria-hidden
              className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </span>
        </button>

        <div className="hidden items-center sm:flex">{actions}</div>
      </div>

      {open && (
        <div className="border-t border-piel-navy/10 p-5 sm:p-6">
          {children}
          <div className="mt-5 flex items-center justify-end border-t border-piel-navy/10 pt-3 sm:hidden">
            {actions}
          </div>
        </div>
      )}
    </Reorder.Item>
  );
}
