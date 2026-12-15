"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import type { Donacion, EstadoDonacion, EstadoSuscripcion, Suscripcion } from "@/lib/donaciones/db";
import {
  ESTADO_ESTILO,
  SUSCRIPCION_ESTILO,
  fecha,
  modalidad,
  nombreMedio,
  pesos,
} from "@/lib/donaciones/formato";
import { SERIES } from "@/lib/donaciones/chartColors";
import { inputClass } from "@/components/panel/ui";

// ---- Piezas comunes ----

type Direccion = "asc" | "desc";
interface Orden<K extends string> {
  clave: K;
  direccion: Direccion;
}

/** Minúsculas y sin acentos, para que "maria" encuentre a "María". */
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const coincide = (busqueda: string, ...campos: (string | null | undefined)[]) => {
  const q = normalizar(busqueda.trim());
  return !q || campos.some((campo) => campo && normalizar(campo).includes(q));
};

const comparar = (a: string | number, b: string | number) =>
  typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "es");

function ordenar<T, K extends string>(filas: T[], orden: Orden<K>, valor: (fila: T, clave: K) => string | number) {
  const signo = orden.direccion === "asc" ? 1 : -1;
  return [...filas].sort((a, b) => signo * comparar(valor(a, orden.clave), valor(b, orden.clave)));
}

const campoClass = inputClass.replace("mt-1.5 ", "");

function Buscador({ valor, onChange, placeholder }: { valor: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block min-w-[14rem] flex-1">
      <span className="sr-only">Buscar</span>
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-piel-text/40"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden
      >
        <circle cx="11" cy="11" r="7" />
        <path strokeLinecap="round" d="M20 20l-3.5-3.5" />
      </svg>
      <input
        type="search"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`${campoClass} pl-10`}
      />
    </label>
  );
}

function Selector({
  etiqueta,
  valor,
  onChange,
  opciones,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  opciones: { valor: string; nombre: string }[];
}) {
  return (
    <label className="block">
      <span className="sr-only">{etiqueta}</span>
      <select value={valor} onChange={(e) => onChange(e.target.value)} className={`${campoClass.replace("w-full ", "")} pr-8`}>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.nombre}
          </option>
        ))}
      </select>
    </label>
  );
}

function Encabezado<K extends string>({
  clave,
  orden,
  onOrden,
  children,
  derecha = false,
  primero = "asc",
}: {
  clave: K;
  orden: Orden<K>;
  onOrden: (o: Orden<K>) => void;
  children: ReactNode;
  derecha?: boolean;
  /** Dirección al tocar la columna por primera vez (fechas y montos: de mayor a menor). */
  primero?: Direccion;
}) {
  const activo = orden.clave === clave;
  const siguiente: Direccion = activo ? (orden.direccion === "asc" ? "desc" : "asc") : primero;
  return (
    <th
      className={`px-5 py-3.5 font-semibold ${derecha ? "text-right" : ""}`}
      aria-sort={activo ? (orden.direccion === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onOrden({ clave, direccion: siguiente })}
        className={`group inline-flex items-center gap-1 uppercase tracking-wide transition hover:text-piel-navy ${
          activo ? "text-piel-navy" : ""
        }`}
      >
        {children}
        <span aria-hidden className={`text-[0.65rem] ${activo ? "opacity-100" : "opacity-0 group-hover:opacity-40"}`}>
          {activo && orden.direccion === "asc" ? "▲" : "▼"}
        </span>
      </button>
    </th>
  );
}

function BarraFiltros({
  children,
  mostrando,
  total,
  hayFiltros,
  onLimpiar,
}: {
  children: ReactNode;
  mostrando: number;
  total: number;
  hayFiltros: boolean;
  onLimpiar: () => void;
}) {
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      <p className="mt-2 flex items-center gap-3 text-xs text-piel-text/60">
        {hayFiltros ? `Mostrando ${mostrando} de ${total}` : `${total} en total`}
        {hayFiltros && (
          <button type="button" onClick={onLimpiar} className="font-semibold text-piel-navy underline-offset-2 hover:underline">
            Limpiar filtros
          </button>
        )}
      </p>
    </div>
  );
}

function SinResultados({ colSpan }: { colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-5 py-10 text-center text-sm text-piel-text/60">
        Nada coincide con los filtros elegidos.
      </td>
    </tr>
  );
}

const theadClass = "border-b border-piel-navy/10 text-xs uppercase tracking-wide text-piel-text/55";
const filaClass = "border-b border-piel-navy/5 transition last:border-0 hover:bg-white/50";

// ---- Donaciones ----

type ClaveDonacion = "fecha" | "donante" | "monto" | "estado" | "medio";
const ORDEN_DONACIONES: Orden<ClaveDonacion> = { clave: "fecha", direccion: "desc" };

const ESTADOS_DONACION: { valor: EstadoDonacion; nombre: string }[] = [
  { valor: "aprobada", nombre: "Aprobadas" },
  { valor: "pendiente", nombre: "Pendientes" },
  { valor: "rechazada", nombre: "Rechazadas" },
  { valor: "devuelta", nombre: "Devueltas" },
];

export function TablaDonaciones({ donaciones }: { donaciones: Donacion[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [frecuencia, setFrecuencia] = useState("");
  const [medio, setMedio] = useState("");
  const [orden, setOrden] = useState(ORDEN_DONACIONES);

  const medios = useMemo(
    () =>
      [...new Set(donaciones.map((d) => d.metodo_pago ?? ""))]
        .map((clave) => ({ valor: clave || "_ninguno", nombre: clave ? nombreMedio(clave) : "Sin dato" }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    [donaciones]
  );

  const filas = useMemo(() => {
    const filtradas = donaciones.filter(
      (d) =>
        (!estado || d.estado === estado) &&
        (!frecuencia || d.frecuencia === frecuencia) &&
        (!medio || (d.metodo_pago ?? "_ninguno") === medio) &&
        coincide(busqueda, d.nombre, d.email, d.mp_payment_id, d.referencia)
    );
    return ordenar(filtradas, orden, (d, clave) => {
      switch (clave) {
        case "fecha":
          return new Date(d.creado_en).getTime();
        case "donante":
          return d.nombre;
        case "monto":
          return Number(d.monto);
        case "estado":
          return d.estado;
        case "medio":
          return d.metodo_pago ? nombreMedio(d.metodo_pago) : "";
      }
    });
  }, [donaciones, busqueda, estado, frecuencia, medio, orden]);

  const hayFiltros = Boolean(busqueda || estado || frecuencia || medio);
  const limpiar = () => {
    setBusqueda("");
    setEstado("");
    setFrecuencia("");
    setMedio("");
  };

  if (donaciones.length === 0) {
    return (
      <div className="glass mt-6 rounded-3xl border-dashed p-6">
        <h2 className="font-semibold text-piel-navy">Todavía no hay donaciones registradas</h2>
        <p className="mt-2 text-sm text-piel-text/75">
          En cuanto alguien done desde{" "}
          <Link href="/se-parte/donar" className="font-semibold text-piel-navy underline">
            la página de Donar
          </Link>
          , va a aparecer acá.
        </p>
      </div>
    );
  }

  const enc = { orden, onOrden: setOrden };

  return (
    <>
      <BarraFiltros mostrando={filas.length} total={donaciones.length} hayFiltros={hayFiltros} onLimpiar={limpiar}>
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre, email o ID de pago" />
        <Selector
          etiqueta="Estado"
          valor={estado}
          onChange={setEstado}
          opciones={[{ valor: "", nombre: "Todos los estados" }, ...ESTADOS_DONACION]}
        />
        <Selector
          etiqueta="Modalidad"
          valor={frecuencia}
          onChange={setFrecuencia}
          opciones={[
            { valor: "", nombre: "Todas las modalidades" },
            { valor: "unica", nombre: "Única" },
            { valor: "mensual", nombre: "Cobro mensual" },
          ]}
        />
        <Selector
          etiqueta="Medio de pago"
          valor={medio}
          onChange={setMedio}
          opciones={[{ valor: "", nombre: "Todos los medios" }, ...medios]}
        />
      </BarraFiltros>

      <div className="glass mt-3 overflow-x-auto rounded-[1.75rem]">
        <table className="w-full min-w-[52rem] text-left text-sm">
          <thead className={theadClass}>
            <tr>
              <Encabezado clave="fecha" primero="desc" {...enc}>Fecha</Encabezado>
              <Encabezado clave="donante" {...enc}>Donante</Encabezado>
              <Encabezado clave="monto" primero="desc" derecha {...enc}>Monto</Encabezado>
              <th className="px-5 py-3.5 font-semibold">Modalidad</th>
              <Encabezado clave="estado" {...enc}>Estado</Encabezado>
              <Encabezado clave="medio" {...enc}>Medio</Encabezado>
              <th className="px-5 py-3.5 font-semibold">ID de pago</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && <SinResultados colSpan={7} />}
            {filas.map((donacion) => (
              <tr key={donacion.id} className={filaClass}>
                <td className="whitespace-nowrap px-5 py-3 tabular-nums text-piel-text/70">
                  {fecha.format(new Date(donacion.creado_en))}
                </td>
                <td className="px-5 py-3">
                  <span className="block font-medium text-piel-navy">{donacion.nombre}</span>
                  <span className="block text-xs text-piel-text/60">{donacion.email}</span>
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums text-piel-navy">
                  {pesos.format(Number(donacion.monto))}
                </td>
                <td className="px-5 py-3 text-piel-text/70">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: donacion.frecuencia === "mensual" ? SERIES.mensual : SERIES.unica }}
                    />
                    {modalidad(donacion.frecuencia)}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ${ESTADO_ESTILO[donacion.estado]}`}>
                    {donacion.estado}
                  </span>
                </td>
                <td className="px-5 py-3 text-piel-text/70">
                  {donacion.metodo_pago ? nombreMedio(donacion.metodo_pago) : "—"}
                </td>
                <td className="px-5 py-3 font-mono text-xs text-piel-text/60">{donacion.mp_payment_id ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ---- Aportes mensuales ----

type ClaveAporte = "alta" | "donante" | "monto" | "duracion" | "estado";
const ORDEN_APORTES: Orden<ClaveAporte> = { clave: "alta", direccion: "desc" };

const ESTADOS_SUSCRIPCION: { valor: EstadoSuscripcion; nombre: string }[] = [
  { valor: "activa", nombre: "Activos" },
  { valor: "pendiente", nombre: "Pendientes" },
  { valor: "pausada", nombre: "Pausados" },
  { valor: "cancelada", nombre: "Cancelados" },
];

export function TablaAportes({ suscripciones }: { suscripciones: Suscripcion[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [duracion, setDuracion] = useState("");
  const [orden, setOrden] = useState(ORDEN_APORTES);

  const filas = useMemo(() => {
    const filtradas = suscripciones.filter(
      (s) =>
        (!estado || s.estado === estado) &&
        (!duracion || (duracion === "con" ? Boolean(s.meses) : !s.meses)) &&
        coincide(busqueda, s.nombre, s.email, s.mp_preapproval_id, s.referencia)
    );
    return ordenar(filtradas, orden, (s, clave) => {
      switch (clave) {
        case "alta":
          return new Date(s.creado_en).getTime();
        case "donante":
          return s.nombre;
        case "monto":
          return Number(s.monto);
        case "duracion":
          // Los que no tienen fecha de fin van al final al ordenar de menor a mayor.
          return s.meses ?? Number.MAX_SAFE_INTEGER;
        case "estado":
          return s.estado;
      }
    });
  }, [suscripciones, busqueda, estado, duracion, orden]);

  const hayFiltros = Boolean(busqueda || estado || duracion);
  const limpiar = () => {
    setBusqueda("");
    setEstado("");
    setDuracion("");
  };

  if (suscripciones.length === 0) {
    return (
      <div className="glass mt-6 rounded-3xl border-dashed p-6">
        <h2 className="font-semibold text-piel-navy">Todavía no hay aportes mensuales</h2>
        <p className="mt-2 text-sm text-piel-text/75">
          Cuando alguien done desde la página de Donar, su aporte mensual va a aparecer acá.
        </p>
      </div>
    );
  }

  const enc = { orden, onOrden: setOrden };

  return (
    <>
      <BarraFiltros mostrando={filas.length} total={suscripciones.length} hayFiltros={hayFiltros} onLimpiar={limpiar}>
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre, email o ID de suscripción" />
        <Selector
          etiqueta="Estado"
          valor={estado}
          onChange={setEstado}
          opciones={[{ valor: "", nombre: "Todos los estados" }, ...ESTADOS_SUSCRIPCION]}
        />
        <Selector
          etiqueta="Duración"
          valor={duracion}
          onChange={setDuracion}
          opciones={[
            { valor: "", nombre: "Cualquier duración" },
            { valor: "con", nombre: "Con fecha de fin" },
            { valor: "sin", nombre: "Sin fecha de fin" },
          ]}
        />
      </BarraFiltros>

      <div className="glass mt-3 overflow-x-auto rounded-[1.75rem]">
        <table className="w-full min-w-[54rem] text-left text-sm">
          <thead className={theadClass}>
            <tr>
              <Encabezado clave="alta" primero="desc" {...enc}>Alta</Encabezado>
              <Encabezado clave="donante" {...enc}>Donante</Encabezado>
              <Encabezado clave="monto" primero="desc" derecha {...enc}>Monto por mes</Encabezado>
              <Encabezado clave="duracion" {...enc}>Duración</Encabezado>
              <Encabezado clave="estado" {...enc}>Estado</Encabezado>
              <th className="px-5 py-3.5 font-semibold">ID de suscripción</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && <SinResultados colSpan={6} />}
            {filas.map((suscripcion) => (
              <tr key={suscripcion.id} className={filaClass}>
                <td className="whitespace-nowrap px-5 py-3 tabular-nums text-piel-text/70">
                  {fecha.format(new Date(suscripcion.creado_en))}
                </td>
                <td className="px-5 py-3">
                  <span className="block font-medium text-piel-navy">{suscripcion.nombre}</span>
                  <span className="block text-xs text-piel-text/60">{suscripcion.email}</span>
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums text-piel-navy">
                  {pesos.format(Number(suscripcion.monto))}
                </td>
                {/* "Sin fecha de fin" también cubre las suscripciones hechas fuera
                    del sitio (por ejemplo, desde un plan de MP): no traen duración. */}
                <td className="whitespace-nowrap px-5 py-3 text-piel-text/70">
                  {suscripcion.meses ? (
                    <>
                      <span className="block">{suscripcion.meses} meses</span>
                      {suscripcion.fin && (
                        <span className="block text-xs tabular-nums text-piel-text/60">
                          hasta el {fecha.format(new Date(suscripcion.fin))}
                        </span>
                      )}
                    </>
                  ) : (
                    "Sin fecha de fin"
                  )}
                </td>
                <td className="px-5 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ${SUSCRIPCION_ESTILO[suscripcion.estado]}`}>
                    {suscripcion.estado}
                  </span>
                </td>
                <td className="px-5 py-3 font-mono text-xs text-piel-text/60">{suscripcion.mp_preapproval_id ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
