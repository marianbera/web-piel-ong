"use client";

import { useState } from "react";
import { SERIES } from "@/lib/donaciones/chartColors";

/**
 * Gráficos del tablero de donaciones, hechos con HTML y CSS (sin librerías):
 * se adaptan solos al ancho, heredan las fuentes del panel y no suman peso.
 * Los colores salen de `lib/donaciones/chartColors`; los textos usan siempre las
 * tintas de texto, nunca el color de la serie.
 */

const pesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});
const decimal = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });

/**
 * Pesos compactos armados a mano: `notation: "compact"` da resultados distintos
 * en Node y en cada navegador ("$250 k" / "$250,0 K"), y eso rompe la hidratación.
 */
function pesosCompactos(n: number) {
  if (n >= 1_000_000) return `$ ${decimal.format(n / 1_000_000)} M`;
  return `$ ${decimal.format(n / 1_000)} mil`;
}

export const formatPesos = (n: number) => pesos.format(n);
/** Pesos compactos para ejes: completos debajo de 10.000, compactos desde ahí. */
export const formatPesosEje = (n: number) => (n < 10_000 ? pesos.format(n) : pesosCompactos(n));

/** Escala "linda": 4 o 5 marcas redondas desde 0 hasta cubrir el máximo. */
function niceTicks(max: number, count = 4, integer = false) {
  if (max <= 0) return [0, 1];
  const rough = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const nice = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? rough;
  // Con cantidades, el paso es entero: no tiene sentido una marca en 2,5 altas.
  const step = integer ? Math.max(1, Math.ceil(nice)) : nice;
  const ticks: number[] = [];
  for (let t = 0; t <= max + step * 0.001; t += step) ticks.push(t);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

export interface ColumnDatum {
  /** Etiqueta corta, para el eje ("dic"). */
  label: string;
  /** Etiqueta completa, para el tooltip y la tabla ("diciembre 2026"). */
  fullLabel: string;
  /** Un valor por serie, en el mismo orden que `series`. */
  values: number[];
  /** Línea extra opcional del tooltip ("4 donaciones"). */
  note?: string;
}

export interface Serie {
  name: string;
  color: string;
}

/**
 * Columnas apiladas (o simples, con una sola serie) sobre una línea de base.
 * Hover y foco de teclado muestran el detalle del mes; "Ver como tabla" deja
 * todos los valores accesibles sin pasar el mouse.
 */
export function ColumnChart({
  data,
  series,
  unit,
  height = "h-60",
  totalLabel = "Total",
  labelEvery = 1,
  periodLabel = "Mes",
}: {
  data: ColumnDatum[];
  series: Serie[];
  /** Sin unidad, los valores son pesos. Con unidad, cantidades: ["alta", "altas"]. */
  unit?: [string, string];
  height?: string;
  totalLabel?: string;
  /** En gráficos angostos, mostrar una de cada N etiquetas del eje X (siempre la última). */
  labelEvery?: number;
  /** Encabezado de la primera columna en la vista de tabla ("Mes", "Día"). */
  periodLabel?: string;
}) {
  // Los formateadores se arman acá: desde un componente de servidor no se pueden
  // pasar funciones como props.
  const format = unit ? (n: number) => `${n} ${n === 1 ? unit[0] : unit[1]}` : formatPesos;
  const formatAxis = unit ? (n: number) => String(n) : formatPesosEje;
  const [active, setActive] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);

  const totals = data.map((d) => d.values.reduce((a, b) => a + b, 0));
  const ticks = niceTicks(Math.max(...totals, 0), unit ? 3 : 4, Boolean(unit));
  const top = ticks[ticks.length - 1];
  const empty = totals.every((t) => t === 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {series.length > 1 ? (
          <ul className="flex flex-wrap items-center gap-4 text-xs text-piel-text/70">
            {series.map((s) => (
              <li key={s.name} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: s.color }} aria-hidden />
                {s.name}
              </li>
            ))}
          </ul>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => setAsTable((v) => !v)}
          className="rounded-full px-2.5 py-1 text-xs font-semibold text-piel-navy/70 transition hover:bg-white/70 hover:text-piel-navy"
        >
          {asTable ? "Ver gráfico" : "Ver como tabla"}
        </button>
      </div>

      {asTable ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-piel-text/55">
              <tr>
                <th className="py-2 pr-4 font-semibold">{periodLabel}</th>
                {series.length > 1 &&
                  series.map((s) => (
                    <th key={s.name} className="py-2 pr-4 text-right font-semibold">
                      {s.name}
                    </th>
                  ))}
                <th className="py-2 text-right font-semibold">{totalLabel}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {data.map((d, i) => (
                <tr key={d.fullLabel} className="border-t border-piel-navy/5">
                  <td className="py-2 pr-4 capitalize text-piel-text/75">{d.fullLabel}</td>
                  {series.length > 1 &&
                    d.values.map((v, j) => (
                      <td key={j} className="py-2 pr-4 text-right text-piel-text/75">
                        {format(v)}
                      </td>
                    ))}
                  <td className="py-2 text-right font-semibold text-piel-navy">{format(totals[i])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4 flex gap-3">
          {/* Eje Y */}
          <div className={`relative ${height} w-16 shrink-0 text-right text-[0.68rem] tabular-nums text-piel-text/50`}>
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(t / top) * 100}%` }}>
                {formatAxis(t)}
              </span>
            ))}
          </div>

          <div className="min-w-0 flex-1">
            <div className={`relative ${height}`}>
              {/* Grilla: líneas finas y continuas, recesivas. */}
              {ticks.map((t) => (
                <div
                  key={t}
                  aria-hidden
                  className={`absolute inset-x-0 border-t ${t === 0 ? "border-piel-navy/25" : "border-piel-navy/[0.07]"}`}
                  style={{ bottom: `${(t / top) * 100}%` }}
                />
              ))}

              {empty && (
                <p className="absolute inset-0 flex items-center justify-center text-sm text-piel-text/50">
                  Todavía no hay datos en este período.
                </p>
              )}

              <div className="absolute inset-0 flex items-end">
                {data.map((d, i) => {
                  const total = totals[i];
                  const dim = active !== null && active !== i;
                  const segments = d.values
                    .map((value, j) => ({ value, color: series[j].color, name: series[j].name }))
                    .filter((s) => s.value > 0);
                  return (
                    <button
                      key={d.fullLabel}
                      type="button"
                      className="group relative flex h-full flex-1 items-end justify-center outline-none"
                      aria-label={`${d.fullLabel}: ${totalLabel.toLowerCase()} ${format(total)}${
                        series.length > 1
                          ? `, ${series.map((s, j) => `${s.name.toLowerCase()} ${format(d.values[j])}`).join(", ")}`
                          : ""
                      }${d.note ? `, ${d.note}` : ""}`}
                      onMouseEnter={() => setActive(i)}
                      onMouseLeave={() => setActive(null)}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(null)}
                    >
                      {/* Banda de hover: más grande que la barra, para apuntar fácil. */}
                      <span
                        aria-hidden
                        className={`absolute inset-x-[12%] bottom-0 top-0 rounded-xl transition ${
                          active === i ? "bg-piel-navy/[0.05]" : ""
                        } group-focus-visible:ring-2 group-focus-visible:ring-piel-blue/40`}
                      />
                      <span
                        aria-hidden
                        className={`relative flex w-[46%] max-w-6 flex-col-reverse gap-[2px] transition-opacity ${
                          dim ? "opacity-45" : ""
                        }`}
                        style={{ height: `${(total / top) * 100}%` }}
                      >
                        {segments.map((s, k) => (
                          <span
                            key={s.name}
                            className={k === segments.length - 1 ? "rounded-t-[4px]" : ""}
                            style={{ backgroundColor: s.color, flexGrow: s.value, flexBasis: 0, minHeight: 2 }}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>

              {active !== null && (
                <div
                  role="presentation"
                  className="glass-strong pointer-events-none absolute top-0 z-10 w-48 -translate-x-1/2 -translate-y-2 rounded-2xl px-4 py-3 text-xs"
                  style={{
                    left: `clamp(6rem, ${((active + 0.5) / data.length) * 100}%, calc(100% - 6rem))`,
                  }}
                >
                  <p className="font-medium capitalize text-piel-text/60">{data[active].fullLabel}</p>
                  <p className="mt-0.5 text-base font-bold tabular-nums text-piel-navy">{format(totals[active])}</p>
                  {series.length > 1 && (
                    <ul className="mt-2 grid gap-1">
                      {series.map((s, j) => (
                        <li key={s.name} className="flex items-center justify-between gap-3">
                          <span className="flex items-center gap-1.5 text-piel-text/60">
                            <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
                            {s.name}
                          </span>
                          <span className="font-semibold tabular-nums text-piel-navy">
                            {format(data[active].values[j])}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {data[active].note && <p className="mt-2 text-piel-text/55">{data[active].note}</p>}
                </div>
              )}
            </div>

            {/* Eje X */}
            <div className="mt-2 flex text-[0.68rem] text-piel-text/55">
              {data.map((d, i) => (
                <span
                  key={d.fullLabel}
                  className={`flex-1 text-center capitalize ${i === data.length - 1 ? "font-semibold text-piel-navy" : ""}`}
                >
                  {(i === data.length - 1 || (data.length - 1 - i) % labelEvery === 0) && d.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export interface Part {
  name: string;
  color: string;
  /** El valor que reparte la barra (cantidad). */
  value: number;
  /** Detalle para la leyenda (por ejemplo, el monto). */
  detail?: string;
  /** Texto dentro del bloque: blanco sobre colores oscuros, casi negro sobre claros. */
  ink?: "light" | "dark";
}

/** Barra segmentada alta: un total repartido en partes, con su porcentaje adentro. */
export function SegmentedBar({ parts, unit }: { parts: Part[]; unit: [string, string] }) {
  const [active, setActive] = useState<number | null>(null);
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  const visible = parts.filter((p) => p.value > 0);

  if (total === 0) {
    return <div className="h-7 rounded-[4px] bg-piel-navy/[0.06]" aria-label="Sin datos todavía" />;
  }

  return (
    <div>
      <div className="flex h-7 gap-[2px]" role="img" aria-label={visible.map((p) => `${p.name}: ${p.value} ${p.value === 1 ? unit[0] : unit[1]}`).join(", ")}>
        {visible.map((p, i) => {
          const share = p.value / total;
          return (
            <span
              key={p.name}
              className={`flex items-center overflow-hidden rounded-[4px] px-2 text-[0.7rem] font-semibold tabular-nums transition-opacity ${
                active !== null && active !== i ? "opacity-50" : ""
              }`}
              style={{
                flexGrow: p.value,
                flexBasis: 0,
                backgroundColor: p.color,
                color: p.ink === "dark" ? "#1a1a2e" : "#ffffff",
              }}
              title={`${p.name}: ${p.value} ${p.value === 1 ? unit[0] : unit[1]} (${Math.round(share * 100)}%)`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
            >
              {/* El porcentaje solo entra si el bloque tiene lugar. */}
              {share >= 0.12 && `${Math.round(share * 100)}%`}
            </span>
          );
        })}
      </div>
      <ul className="mt-4 grid gap-2 text-sm">
        {parts.map((p, i) => (
          <li
            key={p.name}
            className={`flex items-center justify-between gap-3 rounded-xl px-2 py-1 transition ${
              active === visible.indexOf(p) && p.value > 0 ? "bg-white/60" : ""
            }`}
            onMouseEnter={() => p.value > 0 && setActive(visible.indexOf(p))}
            onMouseLeave={() => setActive(null)}
            data-index={i}
          >
            <span className="flex items-center gap-2 text-piel-text/75">
              <span className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: p.color }} aria-hidden />
              {p.name}
            </span>
            <span className="text-right tabular-nums">
              <span className="font-semibold text-piel-navy">{p.value}</span>
              {p.detail && <span className="ml-2 text-xs text-piel-text/55">{p.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barras horizontales de una sola serie, con el monto en la punta. */
export function HorizontalBars({
  rows,
  color = SERIES.unica,
}: {
  rows: { label: string; note?: string; value: number }[];
  color?: string;
}) {
  const max = Math.max(...rows.map((r) => r.value), 0);
  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-piel-text/50">Todavía no hay pagos aprobados.</p>;
  }
  return (
    <ul className="grid gap-3.5">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-piel-text/80">
              {row.label}
              {row.note && <span className="ml-1.5 text-xs text-piel-text/50">{row.note}</span>}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-3 flex-1">
              <div
                className="h-full rounded-r-[4px]"
                style={{ width: `${max ? Math.max((row.value / max) * 100, 1.5) : 0}%`, backgroundColor: color }}
              />
            </div>
            <span className="w-24 shrink-0 text-right text-xs font-semibold tabular-nums text-piel-navy">
              {formatPesos(row.value)}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Mini línea de tendencia para la cifra principal: 12 puntos, el último resaltado. */
export function Sparkline({ values, className = "" }: { values: number[]; className?: string }) {
  const max = Math.max(...values, 1);
  const points = values.map((v, i) => {
    const x = values.length > 1 ? (i / (values.length - 1)) * 100 : 50;
    const y = 100 - (v / max) * 88 - 6;
    return { x, y };
  });
  const last = points[points.length - 1];
  const line = points.map((p) => `${p.x},${p.y}`).join(" ");
  return (
    <div className={`relative ${className}`} aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full overflow-visible">
        <polygon points={`0,100 ${line} 100,100`} fill="rgb(255 255 255 / 0.10)" />
        <polyline
          points={line}
          fill="none"
          stroke="rgb(255 255 255 / 0.55)"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {last && (
        <span
          className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-piel-navy"
          style={{ left: `${last.x}%`, top: `${last.y}%` }}
        />
      )}
    </div>
  );
}
