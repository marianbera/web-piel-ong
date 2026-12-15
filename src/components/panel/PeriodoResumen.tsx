"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import FiltroFechaCampos from "@/components/panel/FiltroFecha";
import { SIN_FILTRO_FECHA, type FiltroFecha } from "@/lib/donaciones/periodo";

/**
 * Período del resumen. Vive en la URL (?periodo=AAAA-MM, o ?periodo=rango con
 * &desde= y &hasta=), así el resumen se arma en el servidor y se puede recargar
 * o compartir el link con el período elegido.
 */
export default function PeriodoResumen({ inicial, meses }: { inicial: FiltroFecha; meses: string[] }) {
  const router = useRouter();
  const [valor, setValor] = useState(inicial);
  const [cargando, startTransition] = useTransition();

  const cambiar = (nuevo: FiltroFecha) => {
    setValor(nuevo);
    const params = new URLSearchParams();
    if (nuevo.mes) params.set("periodo", nuevo.mes);
    if (nuevo.mes === "rango") {
      if (nuevo.desde) params.set("desde", nuevo.desde);
      if (nuevo.hasta) params.set("hasta", nuevo.hasta);
    }
    const query = params.toString();
    startTransition(() => router.replace(query ? `/panel/donaciones?${query}` : "/panel/donaciones", { scroll: false }));
  };

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3" aria-busy={cargando}>
      <span className="text-sm font-semibold text-piel-navy">Período</span>
      <FiltroFechaCampos valor={valor} onChange={cambiar} meses={meses} />
      {valor.mes && (
        <button
          type="button"
          onClick={() => cambiar(SIN_FILTRO_FECHA)}
          className="text-xs font-semibold text-piel-navy underline-offset-2 hover:underline"
        >
          Ver todo
        </button>
      )}
      {cargando && <span className="text-xs text-piel-text/55">Actualizando…</span>}
    </div>
  );
}
