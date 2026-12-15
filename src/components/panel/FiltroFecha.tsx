"use client";

import { inputClass } from "@/components/panel/ui";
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
}: {
  valor: FiltroFecha;
  onChange: (valor: FiltroFecha) => void;
  /** "AAAA-MM", del más nuevo al más viejo. */
  meses: string[];
}) {
  const elegirOpcion = (mes: string) =>
    onChange(mes === "rango" ? { mes, desde: valor.desde, hasta: valor.hasta } : { mes, desde: "", hasta: "" });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="block">
        <span className="sr-only">Fecha</span>
        <select value={valor.mes} onChange={(e) => elegirOpcion(e.target.value)} className={`${campoClass} pr-8`}>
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
        <>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-piel-text/70">
            Desde
            <input
              type="date"
              value={valor.desde}
              max={valor.hasta || undefined}
              onChange={(e) => onChange({ ...valor, desde: e.target.value })}
              className={`${campoClass} py-2`}
            />
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-piel-text/70">
            Hasta
            <input
              type="date"
              value={valor.hasta}
              min={valor.desde || undefined}
              onChange={(e) => onChange({ ...valor, hasta: e.target.value })}
              className={`${campoClass} py-2`}
            />
          </label>
        </>
      )}
    </div>
  );
}
