"use client";

import { useState, type ReactNode } from "react";
import {
  CAMPOS_BANCARIOS,
  MAX_MONTOS,
  etiquetaMonto,
} from "@/lib/admin/donar";
import type { AdminDatosBancarios, AdminDonarConfig } from "@/lib/admin/types";
import {
  cardClass,
  dangerIconButton,
  inputClass,
  labelClass,
  primaryButton,
  secondaryButton,
} from "@/components/panel/ui";

type Estado = "idle" | "saving" | "saved" | "error";

const miles = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** Solo dígitos, sin ceros adelante: "5.000" o "$5000" quedan en "5000". */
const soloDigitos = (texto: string) => texto.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9);

/** Campo de pesos: se escribe con o sin puntos, y se muestra con puntos de miles. */
function CampoPesos({
  valor,
  onChange,
  etiqueta,
  id,
}: {
  valor: string;
  onChange: (digitos: string) => void;
  etiqueta: string;
  id?: string;
}) {
  return (
    <div className="relative">
      <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-piel-navy/45">
        $
      </span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={etiqueta}
        value={valor ? miles.format(Number(valor)) : ""}
        onChange={(e) => onChange(soloDigitos(e.target.value))}
        className={`${inputClass.replace("mt-1.5 ", "")} pl-7 tabular-nums`}
      />
    </div>
  );
}

/** Lista editable de montos: uno por renglón, con botón para quitar y para agregar. */
function ListaMontos({
  montos,
  onChange,
  nombre,
}: {
  montos: string[];
  onChange: (montos: string[]) => void;
  nombre: string;
}) {
  return (
    <div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {montos.map((monto, i) => (
          <li key={i} className="flex items-center gap-2">
            <div className="flex-1">
              <CampoPesos
                valor={monto}
                etiqueta={`${nombre}, monto ${i + 1}`}
                onChange={(digitos) => onChange(montos.map((m, j) => (j === i ? digitos : m)))}
              />
            </div>
            <button
              type="button"
              onClick={() => onChange(montos.filter((_, j) => j !== i))}
              disabled={montos.length === 1}
              aria-label={`Quitar el monto ${monto ? etiquetaMonto(Number(monto)) : i + 1}`}
              title={montos.length === 1 ? "Tiene que quedar al menos un monto" : "Quitar"}
              className={`${dangerIconButton} disabled:pointer-events-none disabled:opacity-30`}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onChange([...montos, ""])}
        disabled={montos.length >= MAX_MONTOS}
        className={`${secondaryButton} mt-3 disabled:pointer-events-none disabled:opacity-50`}
      >
        + Agregar monto
      </button>
      <p className="mt-2 text-xs text-piel-text/55">
        Se muestran ordenados de menor a mayor. Hasta {MAX_MONTOS} montos.
      </p>
    </div>
  );
}

/** Vista previa de los botones de monto, como se ven en la página de Donar. */
function Vista({ montos, sufijo, extra }: { montos: string[]; sufijo: string; extra?: ReactNode }) {
  const validos = [...new Set(montos.filter(Boolean).map(Number))].sort((a, b) => a - b);
  return (
    <div className="mt-5 rounded-2xl bg-white/60 p-4 ring-1 ring-inset ring-piel-navy/[0.06]">
      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-piel-text/50">Así se ve</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {validos.map((valor) => (
          <span
            key={valor}
            className="flex min-w-[6.5rem] flex-col items-center rounded-2xl border-2 border-piel-navy/10 bg-white px-3 py-2.5 text-center"
          >
            <span className="font-heading text-base font-bold tabular-nums text-piel-navy">{etiquetaMonto(valor)}</span>
            <span className="mt-1 text-[0.65rem] text-piel-text/55">{sufijo}</span>
          </span>
        ))}
        {extra}
      </div>
    </div>
  );
}

function Seccion({ titulo, descripcion, children }: { titulo: string; descripcion: ReactNode; children: ReactNode }) {
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold text-piel-navy">{titulo}</h2>
      <p className="mt-1 max-w-2xl text-sm text-piel-text/65">{descripcion}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

const aTexto = (montos: number[]) => montos.map(String);
const aNumeros = (montos: string[]) => montos.filter(Boolean).map(Number);

export default function DonarEditor({ initial }: { initial: AdminDonarConfig }) {
  const [mensuales, setMensuales] = useState(aTexto(initial.montosMensuales));
  const [unicos, setUnicos] = useState(aTexto(initial.montosUnicos));
  const [minimo, setMinimo] = useState(String(initial.montoUnicoMinimo));
  const [maximo, setMaximo] = useState(String(initial.montoUnicoMaximo));
  const [banco, setBanco] = useState<AdminDatosBancarios>(initial.banco);
  const [estado, setEstado] = useState<Estado>("idle");
  const [error, setError] = useState<string | null>(null);

  const guardar = async () => {
    setEstado("saving");
    setError(null);
    try {
      const response = await fetch("/api/panel/donar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          data: {
            montosMensuales: aNumeros(mensuales),
            montosUnicos: aNumeros(unicos),
            montoUnicoMinimo: Number(minimo),
            montoUnicoMaximo: Number(maximo),
            banco,
          },
        }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(json.error ?? "No se pudo guardar.");
      // Se muestra lo que quedó guardado: ordenado, sin repetidos y sin espacios de más.
      const guardado = json.config as AdminDonarConfig;
      setMensuales(aTexto(guardado.montosMensuales));
      setUnicos(aTexto(guardado.montosUnicos));
      setBanco(guardado.banco);
      setEstado("saved");
      window.setTimeout(() => setEstado("idle"), 2500);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo guardar.");
      setEstado("error");
    }
  };

  return (
    <div className="grid gap-5">
      <Seccion
        titulo="Aporte mensual"
        descripcion={
          <>
            Los montos fijos que se pueden elegir para donar todos los meses. En el mensual la persona no
            puede escribir otro monto. Los aportes que ya existen <strong>no cambian</strong>: siguen
            cobrándose con el monto con el que se suscribieron.
          </>
        }
      >
        <ListaMontos montos={mensuales} onChange={setMensuales} nombre="Aporte mensual" />
        <Vista montos={mensuales} sufijo="por mes" />
      </Seccion>

      <Seccion
        titulo="Donación por única vez"
        descripcion="Los montos sugeridos para una donación única. Además, la persona puede elegir “Otro monto” y escribir el que quiera dentro del rango de abajo."
      >
        <ListaMontos montos={unicos} onChange={setUnicos} nombre="Donación única" />

        <div className="mt-6 grid max-w-xl gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="donar-minimo" className={labelClass}>
              “Otro monto”: mínimo
            </label>
            <div className="mt-1.5">
              <CampoPesos id="donar-minimo" valor={minimo} onChange={setMinimo} etiqueta="Monto mínimo" />
            </div>
          </div>
          <div>
            <label htmlFor="donar-maximo" className={labelClass}>
              “Otro monto”: máximo
            </label>
            <div className="mt-1.5">
              <CampoPesos id="donar-maximo" valor={maximo} onChange={setMaximo} etiqueta="Monto máximo" />
            </div>
          </div>
        </div>
        <p className="mt-2 text-xs text-piel-text/55">
          El máximo evita errores de tipeo (un cero de más). Para donaciones mayores, la transferencia.
        </p>

        <Vista
          montos={unicos}
          sufijo="aporte único"
          extra={
            <span className="flex min-w-[6.5rem] flex-col items-center rounded-2xl border-2 border-piel-navy/10 bg-white px-3 py-2.5 text-center">
              <span className="text-sm font-bold text-piel-navy">Otro monto</span>
              <span className="mt-1 text-[0.65rem] text-piel-text/55">el que elijas</span>
            </span>
          }
        />
      </Seccion>

      <Seccion
        titulo="Transferencia bancaria"
        descripcion="Los datos de la cuenta que se muestran en la página de Donar para transferir. Un campo vacío no se muestra. Revisá bien el CBU y el alias: son los que la gente copia."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {CAMPOS_BANCARIOS.map((campo) => (
            <div key={campo.key} className={campo.key === "titular" || campo.key === "cuenta" ? "sm:col-span-2" : ""}>
              <label htmlFor={`banco-${campo.key}`} className={labelClass}>
                {campo.label}
              </label>
              <input
                id={`banco-${campo.key}`}
                type="text"
                value={banco[campo.key]}
                placeholder={campo.placeholder}
                inputMode={campo.key === "cbu" ? "numeric" : undefined}
                onChange={(e) => setBanco({ ...banco, [campo.key]: e.target.value })}
                className={`${inputClass} ${campo.key === "cbu" || campo.key === "alias" ? "font-mono" : ""}`}
              />
            </div>
          ))}
        </div>
      </Seccion>

      <div className="sticky bottom-4 z-20 mt-3">
        <div className="glass-strong flex flex-wrap items-center justify-between gap-3 rounded-full py-2.5 pl-6 pr-2.5">
          <p className="text-sm text-piel-text/70" aria-live="polite">
            {estado === "saved" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100/80 px-2.5 py-1 text-xs font-semibold text-green-800">
                ✓ Cambios guardados y publicados
              </span>
            ) : estado === "error" && error ? (
              <span className="font-semibold text-piel-burgundy">{error}</span>
            ) : (
              "Los cambios se ven en la página de Donar apenas guardás."
            )}
          </p>
          <button type="button" onClick={() => void guardar()} disabled={estado === "saving"} className={primaryButton}>
            {estado === "saving" ? "Guardando…" : "Guardar cambios"}
          </button>
        </div>
      </div>
    </div>
  );
}
