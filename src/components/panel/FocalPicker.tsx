"use client";

import Image from "next/image";
import type { MouseEvent } from "react";

function parse(position: string): [number, number] {
  const match = /^(\d{1,3})% (\d{1,3})%$/.exec(position);
  return match ? [Number(match[1]), Number(match[2])] : [50, 50];
}

/**
 * Encuadre de una foto: se toca la parte que no se puede cortar (una cara, por
 * ejemplo) y el recorte se acomoda a ese punto. Los dos deslizadores hacen lo mismo
 * con el teclado.
 */
export default function FocalPicker({
  src,
  position,
  onChange,
}: {
  src: string;
  position: string;
  onChange: (position: string) => void;
}) {
  const [x, y] = parse(position);

  const pick = (event: MouseEvent<HTMLButtonElement>) => {
    // Con el teclado (Enter) el click no trae coordenadas: para eso están los deslizadores.
    if (event.detail === 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    const percent = (value: number, size: number) =>
      Math.min(100, Math.max(0, Math.round((value / size) * 100)));
    onChange(
      `${percent(event.clientX - box.left, box.width)}% ${percent(event.clientY - box.top, box.height)}%`
    );
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <button
        type="button"
        onClick={pick}
        aria-label="Tocá la parte más importante de la foto"
        className="relative block w-fit shrink-0 cursor-crosshair overflow-hidden rounded-2xl ring-1 ring-piel-navy/10"
      >
        <Image
          src={src}
          alt=""
          width={800}
          height={600}
          sizes="320px"
          className="h-auto max-h-52 w-auto max-w-full"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-piel-burgundy/40 shadow-[0_0_0_2px_rgb(30_26_71/0.55)] transition-all"
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      </button>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-piel-navy">Encuadre</p>
        <p className="mt-1 text-xs text-piel-text/65">
          Tocá en la foto lo que siempre se tiene que ver, por ejemplo una cara.
        </p>
        <div className="mt-3 grid gap-2">
          {(
            [
              ["Horizontal", x, (value: number) => onChange(`${value}% ${y}%`)],
              ["Vertical", y, (value: number) => onChange(`${x}% ${value}%`)],
            ] as const
          ).map(([label, value, set]) => (
            <label key={label} className="flex items-center gap-3 text-xs text-piel-text/65">
              <span className="w-16">{label}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={value}
                onChange={(event) => set(Number(event.target.value))}
                className="min-w-0 max-w-48 flex-1 accent-piel-navy"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
