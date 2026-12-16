"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import type { Transferencia } from "@/lib/donaciones/db";
import { hoyEnArgentina, leerMonto } from "@/lib/donaciones/transferencias";
import { pesos } from "@/lib/donaciones/formato";
import type { MarcasNuevos } from "@/lib/donaciones/nuevos";
import { TablaTransferencias, fechaDeTransferencia } from "@/components/panel/TablasDonaciones";
import { cardClass, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/panel/ui";

/** Lo que se escribe en el formulario, tal cual, antes de validar. */
interface Campos {
  fecha: string;
  monto: string;
  nombre: string;
  email: string;
  documento: string;
  frecuencia: "unica" | "mensual";
  banco_origen: string;
  comprobante: string;
  notas: string;
}

const vacio = (): Campos => ({
  fecha: hoyEnArgentina(),
  monto: "",
  nombre: "",
  email: "",
  documento: "",
  frecuencia: "unica",
  banco_origen: "",
  comprobante: "",
  notas: "",
});

/** "15000.50" (como viene de la base) → "15.000,50" (como se escribe en el campo). */
const montoParaEditar = (monto: string) =>
  new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2, useGrouping: true }).format(Number(monto));

const desdeTransferencia = (t: Transferencia): Campos => ({
  fecha: t.fecha,
  monto: montoParaEditar(t.monto),
  nombre: t.nombre,
  email: t.email,
  documento: t.documento,
  frecuencia: t.frecuencia,
  banco_origen: t.banco_origen,
  comprobante: t.comprobante,
  notas: t.notas,
});

function Campo({
  etiqueta,
  ayuda,
  opcional = false,
  className = "",
  children,
}: {
  etiqueta: string;
  ayuda?: string;
  opcional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className={labelClass}>
        {etiqueta}
        {opcional && <span className="ml-1 font-normal text-piel-text/50">(opcional)</span>}
      </span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-piel-text/55">{ayuda}</span>}
    </label>
  );
}

function Formulario({
  editando,
  cuentaDestino,
  onCerrar,
  onGuardado,
}: {
  editando: Transferencia | null;
  cuentaDestino: string;
  onCerrar: () => void;
  onGuardado: (mensaje: string) => void;
}) {
  const [campos, setCampos] = useState<Campos>(() => (editando ? desdeTransferencia(editando) : vacio()));
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const set = <K extends keyof Campos>(clave: K, valor: Campos[K]) => setCampos((c) => ({ ...c, [clave]: valor }));
  const monto = leerMonto(campos.monto);

  const guardar = async (evento: React.FormEvent) => {
    evento.preventDefault();
    setError(null);
    if (!Number.isFinite(monto) || monto <= 0) {
      setError("Escribí el monto en pesos, por ejemplo 15.000 o 15.000,50.");
      return;
    }

    setGuardando(true);
    try {
      const respuesta = await fetch("/api/panel/transferencias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editando?.id ?? null, data: { ...campos, monto } }),
      });
      const resultado = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) {
        setError(resultado.error ?? "No se pudo guardar. Probá de nuevo en un momento.");
        return;
      }
      onGuardado(
        editando
          ? "Transferencia corregida."
          : `Transferencia de ${pesos.format(monto)} cargada. Ya se suma al resumen.`
      );
    } catch {
      setError("No hay conexión. Probá de nuevo en un momento.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={guardar} className={`${cardClass} mt-6`} noValidate>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-piel-navy">
            {editando ? "Corregir transferencia" : "Cargar una transferencia recibida"}
          </h3>
          <p className="mt-1 text-xs text-piel-text/60">
            Medio de pago: <strong>Transferencia bancaria</strong>
            {cuentaDestino && <> · a la cuenta {cuentaDestino}</>}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Campo etiqueta="Fecha en que se acreditó">
          <input
            type="date"
            required
            value={campos.fecha}
            max={hoyEnArgentina()}
            onChange={(e) => set("fecha", e.target.value)}
            className={inputClass}
          />
        </Campo>

        <Campo etiqueta="Monto recibido" ayuda={Number.isFinite(monto) && monto > 0 ? pesos.format(monto) : "En pesos. Con coma para los centavos."}>
          <span className="relative block">
            <span aria-hidden className="pointer-events-none absolute left-3.5 top-[calc(50%+3px)] -translate-y-1/2 text-sm font-semibold text-piel-navy/45">
              $
            </span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              required
              placeholder="15.000"
              value={campos.monto}
              onChange={(e) => set("monto", e.target.value.replace(/[^\d.,]/g, ""))}
              className={`${inputClass} pl-7 tabular-nums`}
            />
          </span>
        </Campo>

        <Campo etiqueta="Modalidad">
          <select
            value={campos.frecuencia}
            onChange={(e) => set("frecuencia", e.target.value as Campos["frecuencia"])}
            className={inputClass}
          >
            <option value="unica">Donación única</option>
            <option value="mensual">Aporte mensual (transfiere todos los meses)</option>
          </select>
        </Campo>

        <Campo etiqueta="Nombre de quien transfirió" ayuda="Persona o empresa, como figura en el banco.">
          <input
            type="text"
            required
            maxLength={120}
            value={campos.nombre}
            onChange={(e) => set("nombre", e.target.value)}
            className={inputClass}
          />
        </Campo>

        <Campo etiqueta="DNI o CUIT/CUIL" opcional>
          <input
            type="text"
            inputMode="numeric"
            maxLength={20}
            placeholder="20-12345678-9"
            value={campos.documento}
            onChange={(e) => set("documento", e.target.value)}
            className={inputClass}
          />
        </Campo>

        <Campo etiqueta="Email" opcional ayuda="Para agradecerle o mandarle el recibo.">
          <input
            type="email"
            maxLength={160}
            value={campos.email}
            onChange={(e) => set("email", e.target.value)}
            className={inputClass}
          />
        </Campo>

        <Campo etiqueta="Banco o billetera de origen" opcional>
          <input
            type="text"
            maxLength={80}
            placeholder="Galicia, Mercado Pago, Ualá…"
            value={campos.banco_origen}
            onChange={(e) => set("banco_origen", e.target.value)}
            className={inputClass}
          />
        </Campo>

        <Campo etiqueta="N° de operación o comprobante" opcional ayuda="Evita cargar dos veces la misma transferencia.">
          <input
            type="text"
            maxLength={60}
            value={campos.comprobante}
            onChange={(e) => set("comprobante", e.target.value)}
            className={`${inputClass} font-mono`}
          />
        </Campo>

        <Campo etiqueta="Notas" opcional className="sm:col-span-2 lg:col-span-1">
          <textarea
            rows={1}
            maxLength={500}
            value={campos.notas}
            onChange={(e) => set("notas", e.target.value)}
            className={`${inputClass} min-h-[2.75rem] resize-y`}
          />
        </Campo>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50/90 px-4 py-2.5 text-sm text-red-800">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="submit" disabled={guardando} className={primaryButton}>
          {guardando ? "Guardando…" : editando ? "Guardar cambios" : "Cargar transferencia"}
        </button>
        <button type="button" onClick={onCerrar} disabled={guardando} className={secondaryButton}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

/**
 * Solapa de transferencias: el formulario para cargarlas a mano y la tabla.
 * Al guardar o borrar, `router.refresh()` vuelve a leer la base, así la tabla,
 * la cantidad de la solapa y el resumen quedan al día sin recargar la página.
 */
export default function Transferencias({
  transferencias,
  cuentaDestino,
  marcas,
}: {
  transferencias: Transferencia[];
  /** Filas con el tag de donante nuevo (ver nuevos.ts). */
  marcas?: MarcasNuevos;
  /** Cómo se nombra la cuenta de PIEL donde llegan, por ejemplo "Santander · ASOCIACION.PIEL". */
  cuentaDestino: string;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  // `null` = cerrado; `"nueva"` = alta; una transferencia = edición.
  const [formulario, setFormulario] = useState<null | "nueva" | Transferencia>(null);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [borrando, setBorrando] = useState<number | null>(null);
  const arriba = useRef<HTMLDivElement>(null);

  const abrir = (valor: "nueva" | Transferencia) => {
    setAviso(null);
    setFormulario(valor);
    arriba.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const terminar = (texto: string) => {
    setFormulario(null);
    setAviso({ tipo: "ok", texto });
    startTransition(() => router.refresh());
  };

  const borrar = async (t: Transferencia) => {
    const confirmado = window.confirm(
      `¿Borrar la transferencia de ${t.nombre} por ${pesos.format(Number(t.monto))} del ${fechaDeTransferencia(t.fecha)}?\n\nDeja de sumarse al resumen de donaciones.`
    );
    if (!confirmado) return;

    setBorrando(t.id);
    setAviso(null);
    try {
      const respuesta = await fetch(`/api/panel/transferencias?id=${t.id}`, { method: "DELETE" });
      const resultado = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) {
        setAviso({ tipo: "error", texto: resultado.error ?? "No se pudo borrar. Probá de nuevo." });
        return;
      }
      if (typeof formulario === "object" && formulario?.id === t.id) setFormulario(null);
      terminar("Transferencia borrada.");
    } catch {
      setAviso({ tipo: "error", texto: "No hay conexión. Probá de nuevo en un momento." });
    } finally {
      setBorrando(null);
    }
  };

  return (
    <div ref={arriba} className="scroll-mt-6">
      {formulario === null ? (
        <div className="mt-6">
          <button type="button" onClick={() => abrir("nueva")} className={primaryButton}>
            <span aria-hidden className="text-base leading-none">+</span>
            Cargar transferencia
          </button>
        </div>
      ) : (
        <Formulario
          // La key reinicia los campos al pasar de una transferencia a otra.
          key={formulario === "nueva" ? "nueva" : formulario.id}
          editando={formulario === "nueva" ? null : formulario}
          cuentaDestino={cuentaDestino}
          onCerrar={() => setFormulario(null)}
          onGuardado={terminar}
        />
      )}

      {aviso && (
        <p
          role="status"
          className={`mt-4 rounded-xl px-4 py-2.5 text-sm ${
            aviso.tipo === "ok" ? "bg-green-50/90 text-green-800" : "bg-red-50/90 text-red-800"
          }`}
        >
          {aviso.texto}
        </p>
      )}

      <TablaTransferencias
        transferencias={transferencias}
        onEditar={abrir}
        onBorrar={borrar}
        ocupada={borrando}
        marcas={marcas}
      />
    </div>
  );
}
