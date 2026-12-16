"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import type {
  Donacion,
  EstadoDonacion,
  EstadoSuscripcion,
  Suscripcion,
  Transferencia,
} from "@/lib/donaciones/db";
import {
  ESTADO_ESTILO,
  SUSCRIPCION_ESTILO,
  diaLocal,
  fechaCorta,
  hora24,
  modalidad,
  nombreMedio,
  pesos,
} from "@/lib/donaciones/formato";
import { SERIES } from "@/lib/donaciones/chartColors";
import { dangerButton, inputClass, selectFiltroClass } from "@/components/panel/ui";
import FiltroFechaCampos from "@/components/panel/FiltroFecha";
import {
  SIN_FILTRO_FECHA,
  enRango,
  mesesConDatos,
  rangoDelFiltro,
  type FiltroFecha,
} from "@/lib/donaciones/periodo";
import type { MarcasNuevos, NuevoDonante } from "@/lib/donaciones/nuevos";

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
    <label className="relative col-span-2 block sm:min-w-[14rem] sm:flex-1">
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
    <label className="block min-w-0">
      <span className="sr-only">{etiqueta}</span>
      <select value={valor} onChange={(e) => onChange(e.target.value)} className={selectFiltroClass}>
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
      className={`whitespace-nowrap px-5 py-3.5 font-semibold ${derecha ? "text-right" : ""}`}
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
      <div className="grid grid-flow-row-dense grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">{children}</div>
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

/**
 * Filtro por mes o por rango de fechas. `dias` son los días ("AAAA-MM-DD") de
 * todas las filas: de ahí salen los meses que ofrece el desplegable.
 */
function useFiltroFecha(dias: string[]) {
  const [filtro, setFiltro] = useState<FiltroFecha>(SIN_FILTRO_FECHA);
  const meses = useMemo(() => mesesConDatos(dias), [dias]);
  const rango = useMemo(() => rangoDelFiltro(filtro), [filtro]);
  return {
    filtro,
    rango,
    activo: rango !== null,
    limpiar: () => setFiltro(SIN_FILTRO_FECHA),
    campos: <FiltroFechaCampos valor={filtro} onChange={setFiltro} meses={meses} enGrilla />,
  };
}

// ---- Paginación ----

const TAMANOS_PAGINA = [25, 50, 100];

/**
 * Corta las filas ya filtradas y ordenadas en páginas. `filtros` resume los
 * filtros y el orden: cuando cambia, se vuelve a la primera página (se hace al
 * renderizar, sin efecto, para no mostrar un instante la página vieja). Si al
 * recargar los datos hay menos filas, la página se ajusta a la última que exista.
 */
function usePaginacion<T>(filas: T[], filtros: string) {
  const [tamano, setTamano] = useState(TAMANOS_PAGINA[0]);
  const [pagina, setPagina] = useState(1);
  const [filtrosPrevios, setFiltrosPrevios] = useState(filtros);
  if (filtros !== filtrosPrevios) {
    setFiltrosPrevios(filtros);
    setPagina(1);
  }

  const totalPaginas = Math.max(1, Math.ceil(filas.length / tamano));
  const actual = Math.min(pagina, totalPaginas);
  const desde = (actual - 1) * tamano;

  return {
    visibles: filas.slice(desde, desde + tamano),
    paginacion: {
      pagina: actual,
      totalPaginas,
      tamano,
      desde,
      total: filas.length,
      onPagina: setPagina,
      onTamano: (nuevo: number) => {
        setTamano(nuevo);
        setPagina(1);
      },
    },
  };
}

/** Números de página a mostrar: siempre la primera, la última y las vecinas de la actual. */
function numerosDePagina(actual: number, total: number): (number | "…")[] {
  const numeros = new Set([1, total, actual - 1, actual, actual + 1]);
  const lista = [...numeros].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const salida: (number | "…")[] = [];
  lista.forEach((n, i) => {
    if (i > 0 && n - lista[i - 1] > 1) salida.push("…");
    salida.push(n);
  });
  return salida;
}

const botonPagina =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm font-semibold tabular-nums transition disabled:pointer-events-none disabled:opacity-35";

function Paginacion({
  pagina,
  totalPaginas,
  tamano,
  desde,
  total,
  onPagina,
  onTamano,
  unidad,
}: ReturnType<typeof usePaginacion>["paginacion"] & { unidad: string }) {
  if (total === 0) return null;
  const ir = (n: number) => onPagina(Math.min(Math.max(1, n), totalPaginas));

  return (
    <nav aria-label="Páginas" className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 text-xs text-piel-text/60">
        <span className="tabular-nums">
          {desde + 1}–{Math.min(desde + tamano, total)} de {total} {unidad}
        </span>
        <label className="inline-flex items-center gap-2">
          Por página
          <select
            value={tamano}
            onChange={(e) => onTamano(Number(e.target.value))}
            className="rounded-lg border border-piel-navy/12 bg-white/80 px-2 py-1 text-xs text-piel-navy outline-none focus:ring-2 focus:ring-piel-blue/20"
          >
            {TAMANOS_PAGINA.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </div>

      {totalPaginas > 1 && (
        <div className="glass flex items-center gap-1 rounded-full p-1">
          <button
            type="button"
            onClick={() => ir(pagina - 1)}
            disabled={pagina === 1}
            aria-label="Página anterior"
            className={`${botonPagina} text-piel-navy hover:bg-white/80`}
          >
            ‹
          </button>
          {numerosDePagina(pagina, totalPaginas).map((n, i) =>
            n === "…" ? (
              <span key={`hueco-${i}`} aria-hidden className="px-1 text-sm text-piel-text/40">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => ir(n)}
                aria-current={n === pagina ? "page" : undefined}
                aria-label={`Página ${n}`}
                className={`${botonPagina} ${
                  n === pagina
                    ? "bg-piel-navy text-white shadow-[0_6px_16px_-8px_rgb(30_26_71/0.6)]"
                    : "text-piel-navy/70 hover:bg-white/80 hover:text-piel-navy"
                }`}
              >
                {n}
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => ir(pagina + 1)}
            disabled={pagina === totalPaginas}
            aria-label="Página siguiente"
            className={`${botonPagina} text-piel-navy hover:bg-white/80`}
          >
            ›
          </button>
        </div>
      )}
    </nav>
  );
}

/** Fecha arriba y, si hay, la hora debajo (24 h), más chica. */
function CeldaFecha({ valor, conHora = true }: { valor: Date; conHora?: boolean }) {
  return (
    <td className="whitespace-nowrap px-5 py-3 tabular-nums">
      <span className="block text-[0.8125rem] font-medium text-piel-navy">{fechaCorta(valor)}</span>
      {conHora && <span className="block text-xs text-piel-text/55">{hora24.format(valor)} h</span>}
    </td>
  );
}

/**
 * Tag de donante nuevo: en la fila de su primer aporte, durante 60 días. Cuando
 * ya se le agradeció queda en gris, para no escribirle dos veces.
 */
export function EtiquetaNuevo({ agradecido }: { agradecido: boolean }) {
  return agradecido ? (
    <span
      title="Donante nuevo: ya se le agradeció"
      className="ml-2 inline-flex items-center gap-1 rounded-full bg-slate-100/90 px-2 py-0.5 align-middle text-[0.6875rem] font-semibold text-slate-600 ring-1 ring-slate-400/20"
    >
      <span aria-hidden>✓</span> Nuevo
    </span>
  ) : (
    <span
      title="Primer aporte de esta persona: falta agradecerle"
      className="ml-2 inline-flex items-center rounded-full bg-piel-burgundy/10 px-2 py-0.5 align-middle text-[0.6875rem] font-semibold text-piel-burgundy ring-1 ring-piel-burgundy/20"
    >
      Nuevo
    </span>
  );
}

function NombreDonante({ nombre, marca }: { nombre: string; marca: boolean | undefined }) {
  return (
    <span className="block font-medium text-piel-navy">
      {nombre}
      {marca !== undefined && <EtiquetaNuevo agradecido={marca} />}
    </span>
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

export function TablaDonaciones({ donaciones, marcas = {} }: { donaciones: Donacion[]; marcas?: MarcasNuevos }) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [frecuencia, setFrecuencia] = useState("");
  const [medio, setMedio] = useState("");
  const [orden, setOrden] = useState(ORDEN_DONACIONES);
  const dias = useMemo(() => donaciones.map((d) => diaLocal(d.creado_en)), [donaciones]);
  const fecha = useFiltroFecha(dias);
  const rango = fecha.rango;

  const medios = useMemo(
    () =>
      [...new Set(donaciones.map((d) => d.metodo_pago ?? ""))]
        .map((clave) => ({ valor: clave || "_ninguno", nombre: clave ? nombreMedio(clave) : "Sin dato" }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    [donaciones]
  );

  const filas = useMemo(() => {
    const filtradas = donaciones.filter(
      (d, i) =>
        enRango(dias[i], rango) &&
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
  }, [donaciones, dias, rango, busqueda, estado, frecuencia, medio, orden]);

  const { visibles, paginacion } = usePaginacion(
    filas,
    JSON.stringify([busqueda, estado, frecuencia, medio, orden, fecha.filtro])
  );

  const hayFiltros = Boolean(busqueda || estado || frecuencia || medio || fecha.activo);
  const limpiar = () => {
    fecha.limpiar();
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
        {fecha.campos}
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
            {visibles.map((donacion) => (
              <tr key={donacion.id} className={filaClass}>
                <CeldaFecha valor={new Date(donacion.creado_en)} />
                <td className="px-5 py-3">
                  <NombreDonante nombre={donacion.nombre} marca={marcas[`d:${donacion.id}`]} />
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

      <Paginacion {...paginacion} unidad="donaciones" />
    </>
  );
}

// ---- Aportes mensuales ----

type ClaveAporte = "alta" | "donante" | "monto" | "estado";
const ORDEN_APORTES: Orden<ClaveAporte> = { clave: "alta", direccion: "desc" };

const ESTADOS_SUSCRIPCION: { valor: EstadoSuscripcion; nombre: string }[] = [
  { valor: "activa", nombre: "Activos" },
  { valor: "pausada", nombre: "Pausados" },
  { valor: "cancelada", nombre: "Cancelados" },
];

export function TablaAportes({
  suscripciones,
  marcas = {},
}: {
  suscripciones: Suscripcion[];
  marcas?: MarcasNuevos;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [orden, setOrden] = useState(ORDEN_APORTES);
  const dias = useMemo(() => suscripciones.map((s) => diaLocal(s.creado_en)), [suscripciones]);
  const fecha = useFiltroFecha(dias);
  const rango = fecha.rango;

  const filas = useMemo(() => {
    const filtradas = suscripciones.filter(
      (s, i) =>
        enRango(dias[i], rango) &&
        (!estado || s.estado === estado) &&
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
        case "estado":
          return s.estado;
      }
    });
  }, [suscripciones, dias, rango, busqueda, estado, orden]);

  const { visibles, paginacion } = usePaginacion(filas, JSON.stringify([busqueda, estado, orden, fecha.filtro]));

  const hayFiltros = Boolean(busqueda || estado || fecha.activo);
  const limpiar = () => {
    fecha.limpiar();
    setBusqueda("");
    setEstado("");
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
        {fecha.campos}
        <Selector
          etiqueta="Estado"
          valor={estado}
          onChange={setEstado}
          opciones={[{ valor: "", nombre: "Todos los estados" }, ...ESTADOS_SUSCRIPCION]}
        />
      </BarraFiltros>

      <div className="glass mt-3 overflow-x-auto rounded-[1.75rem]">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead className={theadClass}>
            <tr>
              <Encabezado clave="alta" primero="desc" {...enc}>Alta</Encabezado>
              <Encabezado clave="donante" {...enc}>Donante</Encabezado>
              <Encabezado clave="monto" primero="desc" derecha {...enc}>Monto por mes</Encabezado>
              <Encabezado clave="estado" {...enc}>Estado</Encabezado>
              <th className="px-5 py-3.5 font-semibold">ID de suscripción</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && <SinResultados colSpan={5} />}
            {visibles.map((suscripcion) => (
              <tr key={suscripcion.id} className={filaClass}>
                <CeldaFecha valor={new Date(suscripcion.creado_en)} />
                <td className="px-5 py-3">
                  <NombreDonante
                    nombre={suscripcion.nombre}
                    marca={suscripcion.mp_preapproval_id ? marcas[`s:${suscripcion.mp_preapproval_id}`] : undefined}
                  />
                  <span className="block text-xs text-piel-text/60">{suscripcion.email}</span>
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums text-piel-navy">
                  {pesos.format(Number(suscripcion.monto))}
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

      <Paginacion {...paginacion} unidad="aportes" />
    </>
  );
}

// ---- Transferencias ----

type ClaveTransferencia = "fecha" | "donante" | "monto" | "banco";
const ORDEN_TRANSFERENCIAS: Orden<ClaveTransferencia> = { clave: "fecha", direccion: "desc" };

/** "2026-12-15" → "15/12/2026". La fecha viene como texto para no correrse de día. */
export const fechaDeTransferencia = (valor: string) => valor.split("-").reverse().join("/");

export function TablaTransferencias({
  transferencias,
  onEditar,
  onBorrar,
  ocupada,
  marcas = {},
}: {
  transferencias: Transferencia[];
  marcas?: MarcasNuevos;
  onEditar: (transferencia: Transferencia) => void;
  onBorrar: (transferencia: Transferencia) => void;
  /** Id de la fila que se está borrando: sus botones quedan deshabilitados. */
  ocupada: number | null;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [frecuencia, setFrecuencia] = useState("");
  const [orden, setOrden] = useState(ORDEN_TRANSFERENCIAS);
  const dias = useMemo(() => transferencias.map((t) => t.fecha), [transferencias]);
  const fecha = useFiltroFecha(dias);
  const rango = fecha.rango;

  const filas = useMemo(() => {
    const filtradas = transferencias.filter(
      (t) =>
        enRango(t.fecha, rango) &&
        (!frecuencia || t.frecuencia === frecuencia) &&
        coincide(busqueda, t.nombre, t.email, t.documento, t.comprobante, t.banco_origen, t.notas)
    );
    return ordenar(filtradas, orden, (t, clave) => {
      switch (clave) {
        case "fecha":
          // Misma fecha: la cargada después va primero.
          return `${t.fecha}-${String(t.id).padStart(12, "0")}`;
        case "donante":
          return t.nombre;
        case "monto":
          return Number(t.monto);
        case "banco":
          return t.banco_origen;
      }
    });
  }, [transferencias, rango, busqueda, frecuencia, orden]);

  const { visibles, paginacion } = usePaginacion(filas, JSON.stringify([busqueda, frecuencia, orden, fecha.filtro]));

  const hayFiltros = Boolean(busqueda || frecuencia || fecha.activo);
  const limpiar = () => {
    fecha.limpiar();
    setBusqueda("");
    setFrecuencia("");
  };

  if (transferencias.length === 0) {
    return (
      <div className="glass mt-6 rounded-3xl border-dashed p-6">
        <h2 className="font-semibold text-piel-navy">Todavía no hay transferencias cargadas</h2>
        <p className="mt-2 text-sm text-piel-text/75">
          Cuando llegue una transferencia a la cuenta del banco, cargala con el botón{" "}
          <strong>Cargar transferencia</strong>: se suma sola al resumen de donaciones.
        </p>
      </div>
    );
  }

  const enc = { orden, onOrden: setOrden };

  return (
    <>
      <BarraFiltros mostrando={filas.length} total={transferencias.length} hayFiltros={hayFiltros} onLimpiar={limpiar}>
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre, DNI/CUIT, banco o N° de operación" />
        {fecha.campos}
        <Selector
          etiqueta="Modalidad"
          valor={frecuencia}
          onChange={setFrecuencia}
          opciones={[
            { valor: "", nombre: "Todas las modalidades" },
            { valor: "unica", nombre: "Única" },
            { valor: "mensual", nombre: "Aporte mensual" },
          ]}
        />
      </BarraFiltros>

      <div className="glass mt-3 overflow-x-auto rounded-[1.75rem]">
        <table className="w-full min-w-[60rem] text-left text-sm">
          <thead className={theadClass}>
            <tr>
              <Encabezado clave="fecha" primero="desc" {...enc}>Acreditada</Encabezado>
              <Encabezado clave="donante" {...enc}>Donante</Encabezado>
              <Encabezado clave="monto" primero="desc" derecha {...enc}>Monto</Encabezado>
              <th className="px-5 py-3.5 font-semibold">Modalidad</th>
              <Encabezado clave="banco" {...enc}>Banco de origen</Encabezado>
              <th className="px-5 py-3.5 font-semibold">N° de operación</th>
              <th className="px-5 py-3.5 font-semibold">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && <SinResultados colSpan={7} />}
            {visibles.map((t) => (
              <tr key={t.id} className={filaClass}>
                <CeldaFecha valor={new Date(`${t.fecha}T12:00:00Z`)} conHora={false} />
                <td className="px-5 py-3">
                  <NombreDonante nombre={t.nombre} marca={marcas[`t:${t.id}`]} />
                  {(t.email || t.documento) && (
                    <span className="block text-xs text-piel-text/60">
                      {[t.documento, t.email].filter(Boolean).join(" · ")}
                    </span>
                  )}
                  {t.notas && (
                    <span className="mt-0.5 block max-w-xs truncate text-xs italic text-piel-text/55" title={t.notas}>
                      {t.notas}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums text-piel-navy">
                  {pesos.format(Number(t.monto))}
                </td>
                <td className="px-5 py-3 text-piel-text/70">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: t.frecuencia === "mensual" ? SERIES.mensual : SERIES.unica }}
                    />
                    {t.frecuencia === "mensual" ? "Aporte mensual" : "Única"}
                  </span>
                </td>
                <td className="px-5 py-3 text-piel-text/70">{t.banco_origen || "—"}</td>
                <td className="px-5 py-3 font-mono text-xs text-piel-text/60">{t.comprobante || "—"}</td>
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  <span className="inline-flex gap-2">
                    <button
                      type="button"
                      onClick={() => onEditar(t)}
                      disabled={ocupada === t.id}
                      className="inline-flex items-center justify-center rounded-full border border-piel-navy/15 bg-white/60 px-3 py-1.5 text-xs font-semibold text-piel-navy transition hover:bg-piel-navy hover:text-white disabled:opacity-40"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => onBorrar(t)}
                      disabled={ocupada === t.id}
                      className={`${dangerButton} disabled:opacity-40`}
                    >
                      {ocupada === t.id ? "Borrando…" : "Borrar"}
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Paginacion {...paginacion} unidad="transferencias" />
    </>
  );
}

// ---- Nuevos donantes ----

type ClaveNuevo = "fecha" | "donante" | "monto" | "hasta";
const ORDEN_NUEVOS: Orden<ClaveNuevo> = { clave: "fecha", direccion: "desc" };

const MEDIO_NUEVO: Record<NuevoDonante["medio"], string> = {
  unica: "Donación única",
  mensual: "Aporte mensual",
  transferencia: "Transferencia",
};

const ASUNTO_GRACIAS = "¡Gracias por tu donación a PIEL!";

/** "2027-02-12" → "12 feb 2027". */
const fechaDeDia = (dia: string) => fechaCorta(new Date(`${dia}T15:00:00Z`));

/**
 * Quién donó por primera vez, para escribirle y agradecerle. Al tocar "Ya le
 * agradecí" se guarda en la base y la fila pasa a "Agradecidos"; el tag se va
 * solo a los 60 días del primer aporte. `router.refresh()` vuelve a leer la
 * base, así el número de la solapa y los tags de las otras tablas quedan al día.
 */
export function TablaNuevosDonantes({ nuevos, dias }: { nuevos: NuevoDonante[]; dias: number }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("pendientes");
  const [orden, setOrden] = useState(ORDEN_NUEVOS);
  // Lo que se tocó y todavía no volvió de la base: clave → agradecido o no.
  const [cambios, setCambios] = useState<Record<string, boolean>>({});
  const [guardando, setGuardando] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string; deshacer?: NuevoDonante } | null>(null);

  const agradecido = (n: NuevoDonante) => cambios[n.clave] ?? n.agradecidoEn !== null;

  const filas = useMemo(() => {
    const filtradas = nuevos.filter(
      (n) =>
        (estado === "todos" || (estado === "agradecidos") === (cambios[n.clave] ?? n.agradecidoEn !== null)) &&
        coincide(busqueda, n.nombre, n.email, n.documento)
    );
    return ordenar(filtradas, orden, (n, clave) => {
      switch (clave) {
        case "fecha":
          return n.primerAporte;
        case "donante":
          return n.nombre;
        case "monto":
          return n.monto;
        case "hasta":
          return n.hasta;
      }
    });
  }, [nuevos, estado, cambios, busqueda, orden]);

  const { visibles, paginacion } = usePaginacion(filas, JSON.stringify([busqueda, estado, orden]));

  const marcar = async (n: NuevoDonante, valor: boolean) => {
    setGuardando(n.clave);
    setAviso(null);
    setCambios((c) => ({ ...c, [n.clave]: valor }));
    try {
      const respuesta = await fetch("/api/panel/agradecidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clave: n.clave, agradecido: valor }),
      });
      const resultado = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(resultado.error ?? "No se pudo guardar. Probá de nuevo.");
      setAviso(
        valor
          ? { tipo: "ok", texto: `${n.nombre} quedó como agradecido.`, deshacer: n }
          : { tipo: "ok", texto: `${n.nombre} volvió a "Sin agradecer".` }
      );
      startTransition(() => router.refresh());
    } catch (caught) {
      setCambios((c) => {
        const resto = { ...c };
        delete resto[n.clave];
        return resto;
      });
      setAviso({
        tipo: "error",
        texto: caught instanceof TypeError ? "No hay conexión. Probá de nuevo en un momento." : (caught as Error).message,
      });
    } finally {
      setGuardando(null);
    }
  };

  const emails = [...new Set(filas.map((n) => n.email).filter(Boolean))];
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(emails.join(", "));
      setAviso({
        tipo: "ok",
        texto: `${emails.length === 1 ? "Se copió 1 email" : `Se copiaron ${emails.length} emails`}: pegalos en "CCO" del mail, así nadie ve las direcciones de los demás.`,
      });
    } catch {
      setAviso({ tipo: "error", texto: "El navegador no dejó copiar. Seleccioná los emails de la tabla a mano." });
    }
  };

  if (nuevos.length === 0) {
    return (
      <div className="glass mt-6 rounded-3xl border-dashed p-6">
        <h2 className="font-semibold text-piel-navy">Todavía no hay donantes nuevos</h2>
        <p className="mt-2 text-sm text-piel-text/75">
          Cada persona que done por primera vez va a aparecer acá durante {dias} días, para que le escribas y le
          agradezcas.
        </p>
      </div>
    );
  }

  const enc = { orden, onOrden: setOrden };
  const hayFiltros = Boolean(busqueda || estado !== "pendientes");

  return (
    <>
      <BarraFiltros
        mostrando={filas.length}
        // Sin filtros a la vista se muestran los que faltan agradecer: ese es el total.
        total={hayFiltros ? nuevos.length : filas.length}
        hayFiltros={hayFiltros}
        onLimpiar={() => {
          setBusqueda("");
          setEstado("pendientes");
        }}
      >
        <Buscador valor={busqueda} onChange={setBusqueda} placeholder="Buscar por nombre o email" />
        <Selector
          etiqueta="Agradecimiento"
          valor={estado}
          onChange={setEstado}
          opciones={[
            { valor: "pendientes", nombre: "Sin agradecer" },
            { valor: "agradecidos", nombre: "Ya agradecidos" },
            { valor: "todos", nombre: "Todos" },
          ]}
        />
        <button
          type="button"
          onClick={copiar}
          disabled={emails.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-piel-navy/12 bg-white/80 px-3.5 py-2.5 text-[0.8125rem] font-semibold text-piel-navy transition hover:bg-piel-navy hover:text-white disabled:pointer-events-none disabled:opacity-40 sm:text-sm"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path strokeLinecap="round" d="M5 15V6a2 2 0 0 1 2-2h9" />
          </svg>
          Copiar {emails.length === 1 ? "1 email" : `${emails.length} emails`}
        </button>
      </BarraFiltros>

      {aviso && (
        <p
          role="status"
          className={`mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-4 py-2.5 text-sm ${
            aviso.tipo === "ok" ? "bg-green-50/90 text-green-800" : "bg-red-50/90 text-red-800"
          }`}
        >
          {aviso.texto}
          {aviso.deshacer && (
            <button
              type="button"
              onClick={() => aviso.deshacer && marcar(aviso.deshacer, false)}
              className="font-semibold underline underline-offset-2"
            >
              Deshacer
            </button>
          )}
        </p>
      )}

      <div className="glass mt-3 overflow-x-auto rounded-[1.75rem]">
        <table className="w-full min-w-[56rem] text-left text-sm">
          <thead className={theadClass}>
            <tr>
              <Encabezado clave="fecha" primero="desc" {...enc}>Primer aporte</Encabezado>
              <Encabezado clave="donante" {...enc}>Donante</Encabezado>
              <Encabezado clave="monto" primero="desc" derecha {...enc}>Monto</Encabezado>
              <th className="px-5 py-3.5 font-semibold">Cómo donó</th>
              <Encabezado clave="hasta" {...enc}>Nuevo hasta</Encabezado>
              <th className="px-5 py-3.5 font-semibold">Agradecimiento</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-sm text-piel-text/60">
                  {estado === "pendientes" && !busqueda
                    ? "No queda nadie por agradecer. ¡Bien ahí!"
                    : "Nada coincide con los filtros elegidos."}
                </td>
              </tr>
            )}
            {visibles.map((n) => {
              const listo = agradecido(n);
              return (
                <tr key={n.clave} className={filaClass}>
                  <CeldaFecha valor={new Date(n.primerAporte)} conHora={n.medio !== "transferencia"} />
                  <td className="px-5 py-3">
                    <span className="block font-medium text-piel-navy">{n.nombre}</span>
                    {n.email ? (
                      <a
                        href={`mailto:${n.email}?subject=${encodeURIComponent(ASUNTO_GRACIAS)}`}
                        className="block text-xs text-piel-blue underline-offset-2 hover:underline"
                      >
                        {n.email}
                      </a>
                    ) : (
                      <span className="block text-xs text-piel-burgundy/80">
                        Sin email{n.documento ? ` · ${n.documento}` : ""}: no se le puede escribir
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums">
                    <span className="block font-semibold text-piel-navy">{pesos.format(n.monto)}</span>
                    {n.aportes > 1 && (
                      <span className="block text-xs text-piel-text/55">
                        {n.aportes} aportes · {pesos.format(n.total)}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-piel-text/70">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: n.medio === "mensual" ? SERIES.mensual : SERIES.unica }}
                      />
                      {MEDIO_NUEVO[n.medio]}
                    </span>
                    {n.metodoPago && <span className="block text-xs text-piel-text/55">{nombreMedio(n.metodoPago)}</span>}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-[0.8125rem] text-piel-text/70">{fechaDeDia(n.hasta)}</td>
                  <td className="whitespace-nowrap px-5 py-3">
                    {listo ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="rounded-full bg-green-100/80 px-2.5 py-1 text-xs font-semibold text-green-800 ring-1 ring-green-600/15">
                          ✓ Agradecido{n.agradecidoEn ? ` el ${fechaCorta(new Date(n.agradecidoEn))}` : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() => marcar(n, false)}
                          disabled={guardando === n.clave}
                          className="text-xs font-semibold text-piel-text/55 underline-offset-2 hover:text-piel-navy hover:underline disabled:opacity-40"
                        >
                          Desmarcar
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => marcar(n, true)}
                        disabled={guardando === n.clave}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-piel-navy px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-piel-navy/85 disabled:opacity-40"
                      >
                        <span aria-hidden>✓</span>
                        {guardando === n.clave ? "Guardando…" : "Ya le agradecí"}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Paginacion {...paginacion} unidad="donantes" />
    </>
  );
}
