"use client";

import { inputClass, selectFiltroClass } from "@/components/panel/ui";
import { nombreMes, type FiltroFecha } from "@/lib/donaciones/periodo";

const campoClass = inputClass.replace("mt-1.5 ", "").replace("w-full ", "");

/**
 * Filtro de fecha: un desplegable con "Todas las fechas", cada mes con datos y
 * "Elegir fechas…", que abre dos campos Desde / Hasta. Es controlado: las tablas
 * lo guardan en su estado y el resumen, en la URL.
 */
export default function FiltroFechaCampos({
  valor,
  onChange,
  meses,
  enGrilla = false,
}: {
  valor: FiltroFecha;
  onChange: (valor: FiltroFecha) => void;
  /** "AAAA-MM", del más nuevo al más viejo. */
  meses: string[];
  /**
   * Dentro de la barra de filtros de las tablas: en mobile sus campos pasan a ser
   * celdas de la grilla de dos columnas, como los demás desplegables.
   */
  enGrilla?: boolean;
}) {
  const elegirOpcion = (mes: string) =>
    onChange(mes === "rango" ? { mes, desde: valor.desde, hasta: valor.hasta } : { mes, desde: "", hasta: "" });
  const etiquetaFecha = `inline-flex items-center gap-2 text-xs font-medium text-piel-text/70 ${enGrilla ? "min-w-0" : ""}`;
  const campoFecha = `${campoClass} py-2 ${enGrilla ? "min-w-0 flex-1 px-2.5 sm:flex-none sm:px-3.5" : ""}`;

  return (
    <div className={enGrilla ? "contents sm:flex sm:flex-wrap sm:items-center sm:gap-2" : "flex flex-wrap items-center gap-2"}>
      <label className={enGrilla ? "block min-w-0" : "block"}>
        <span className="sr-only">Fecha</span>
        <select
          value={valor.mes}
          onChange={(e) => elegirOpcion(e.target.value)}
          className={enGrilla ? selectFiltroClass : `${campoClass} pr-8`}
        >
          <option value="">Todas las fechas</option>
          <optgroup label="Por mes">
            {meses.map((mes) => (
              <option key={mes} value={mes}>
                {nombreMes(mes)}
              </option>
            ))}
          </optgroup>
          <option value="rango">Elegir fechas…</option>
        </select>
      </label>

      {valor.mes === "rango" && (
        // En la grilla, Desde y Hasta comparten una fila entera.
        <div className={enGrilla ? "col-span-2 grid grid-cols-2 gap-2 sm:contents" : "contents"}>
          <label className={etiquetaFecha}>
            Desde
            <input
              type="date"
              value={valor.desde}
              max={valor.hasta || undefined}
              onChange={(e) => onChange({ ...valor, desde: e.target.value })}
              className={campoFecha}
            />
          </label>
          <label className={etiquetaFecha}>
            Hasta
            <input
              type="date"
              value={valor.hasta}
              min={valor.desde || undefined}
              onChange={(e) => onChange({ ...valor, hasta: e.target.value })}
              className={campoFecha}
            />
          </label>
        </div>
      )}
    </div>
  );
}
