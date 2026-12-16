import Link from "next/link";
import {
  isDonationsDbConfigured,
  listarAgradecidos,
  listarDonaciones,
  listarSuscripciones,
  listarTransferencias,
  obtenerEstadisticas,
  obtenerResumen,
  type Agrupado,
  type Donacion,
  type EstadisticasDonaciones,
  type EstadoDonacion,
  type EstadoSuscripcion,
  type ResumenDonaciones,
  type Suscripcion,
  type Transferencia,
} from "@/lib/donaciones/db";
import { isMercadoPagoConfigured } from "@/lib/donaciones/mercadopago";
import { DEMO_CORTE_DIAS, demoAgradecidos, demoData, isDemoMode } from "@/lib/donaciones/demo";
import {
  DIAS_NUEVO,
  calcularNuevosDonantes,
  marcasDeNuevos,
  sumarDias,
  type NuevoDonante,
} from "@/lib/donaciones/nuevos";
import ExportarExcel from "@/components/panel/ExportarExcel";
import { TablaAportes, TablaDonaciones, TablaNuevosDonantes } from "@/components/panel/TablasDonaciones";
import { diaLocal, nombreMedio, pesos } from "@/lib/donaciones/formato";
import {
  esMes,
  etiquetaRango,
  mesesConDatos,
  rangoDelFiltro,
  type FiltroFecha,
} from "@/lib/donaciones/periodo";
import { resumenDelPeriodo } from "@/lib/donaciones/resumenPeriodo";
import PeriodoResumen from "@/components/panel/PeriodoResumen";
import PanelHeader from "@/components/panel/PanelHeader";
import RecargarDatos from "@/components/panel/RecargarDatos";
import Transferencias from "@/components/panel/Transferencias";
import { getDonarConfigAdmin } from "@/lib/admin/store";
import {
  ColumnChart,
  HorizontalBars,
  SegmentedBar,
  Sparkline,
  type Part,
} from "@/components/panel/charts";
import { SERIES, STATUS } from "@/lib/donaciones/chartColors";

export const dynamic = "force-dynamic";

// Los meses vienen como "AAAA-MM": se formatean en UTC para no correrse de mes.
const mesCorto = new Intl.DateTimeFormat("es-AR", { month: "short", timeZone: "UTC" });
const mesLargo = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });
const fechaDeMes = (mes: string) => {
  const [y, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15));
};

const ESTADOS_DONACION: { clave: EstadoDonacion; nombre: string; color: string; ink?: "dark" }[] = [
  { clave: "aprobada", nombre: "Aprobadas", color: STATUS.good },
  { clave: "pendiente", nombre: "Pendientes", color: STATUS.warning, ink: "dark" },
  { clave: "rechazada", nombre: "Rechazadas", color: STATUS.critical },
  { clave: "devuelta", nombre: "Devueltas", color: STATUS.neutral, ink: "dark" },
];

const ESTADOS_SUSCRIPCION: { clave: EstadoSuscripcion; nombre: string; color: string; ink?: "dark" }[] = [
  { clave: "activa", nombre: "Activos", color: STATUS.good },
  { clave: "pausada", nombre: "Pausados", color: STATUS.neutral, ink: "dark" },
  { clave: "cancelada", nombre: "Cancelados", color: STATUS.critical },
];

function partes(
  estados: { clave: string; nombre: string; color: string; ink?: "dark" }[],
  filas: Agrupado[],
  conMonto: boolean
): Part[] {
  return estados.map((estado) => {
    const fila = filas.find((f) => f.clave === estado.clave);
    return {
      name: estado.nombre,
      color: estado.color,
      ink: estado.ink ?? "light",
      value: fila?.cantidad ?? 0,
      detail: conMonto && fila ? pesos.format(fila.monto) : undefined,
    };
  });
}

function Aviso({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="glass mt-6 rounded-3xl border-dashed p-6">
      <h2 className="font-semibold text-piel-navy">{titulo}</h2>
      <div className="mt-2 text-sm text-piel-text/75">{children}</div>
    </div>
  );
}

function Card({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`glass rounded-[1.75rem] p-5 sm:p-6 ${className}`}>
      <h2 className="font-semibold text-piel-navy">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-piel-text/60">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <li className="glass rounded-3xl p-5">
      <p className="text-xs font-medium text-piel-text/60">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-piel-navy">{value}</p>
      {hint && <p className="mt-1 text-xs text-piel-text/50">{hint}</p>}
    </li>
  );
}

function Delta({
  actual,
  anterior,
  nombre = "el mes anterior",
}: {
  actual: number;
  anterior: number;
  /** Con qué se compara: "el mes anterior", "los 30 días anteriores". */
  nombre?: string;
}) {
  if (anterior === 0) {
    return <span className="text-sm text-white/60">Sin recaudación en {nombre} para comparar</span>;
  }
  const cambio = (actual - anterior) / anterior;
  const sube = cambio >= 0;
  return (
    <span className="inline-flex items-center gap-2 text-sm text-white/75">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
          sube ? "bg-emerald-400/20 text-emerald-100" : "bg-red-400/20 text-red-100"
        }`}
      >
        <span aria-hidden>{sube ? "▲" : "▼"}</span>
        {sube ? "+" : "−"}
        {Math.abs(Math.round(cambio * 100))}%
      </span>
      vs. {nombre} ({pesos.format(anterior)})
    </span>
  );
}

const SOLAPAS = [
  { clave: "resumen", nombre: "Resumen" },
  { clave: "donaciones", nombre: "Donaciones" },
  // En mobile la solapa ocupa media fila: el nombre completo no entra.
  { clave: "aportes", nombre: "Aportes mensuales", corto: "Mensuales" },
  { clave: "transferencias", nombre: "Transferencias" },
  // Quinta solapa: en mobile ocupa la fila entera, debajo de la grilla de 2×2.
  { clave: "nuevos", nombre: "Nuevos donantes", ancho: true },
] as const;
type Solapa = (typeof SOLAPAS)[number]["clave"];

/** Solapas del tablero: cada una es un ?tab= distinto, así se pueden compartir y recargar. */
function Solapas({
  activa,
  cantidades,
  destacada,
}: {
  activa: Solapa;
  cantidades: Partial<Record<Solapa, number>>;
  /** Solapa cuyo número pide atención (donantes sin agradecer). */
  destacada?: Solapa;
}) {
  return (
    // En mobile, una grilla de 2×2 con solapas del mismo ancho; desde sm, una sola tira.
    <nav
      aria-label="Secciones de donaciones"
      className="glass mt-8 grid grid-cols-2 gap-1 rounded-[1.6rem] p-1 sm:inline-flex sm:flex-wrap sm:rounded-full"
    >
      {SOLAPAS.map((solapa) => {
        const actual = solapa.clave === activa;
        const cantidad = cantidades[solapa.clave];
        const llamativa = solapa.clave === destacada && !actual && Boolean(cantidad);
        return (
          <Link
            key={solapa.clave}
            href={solapa.clave === "resumen" ? "/panel/donaciones" : `/panel/donaciones?tab=${solapa.clave}`}
            scroll={false}
            aria-current={actual ? "page" : undefined}
            className={`${"ancho" in solapa ? "col-span-2 sm:col-span-1 " : ""}inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-2 text-[0.8125rem] font-semibold transition sm:gap-2 sm:px-4 sm:text-sm ${
              actual
                ? "bg-piel-navy text-white shadow-[0_6px_16px_-8px_rgb(30_26_71/0.6)]"
                : "text-piel-navy/70 hover:bg-white/70 hover:text-piel-navy"
            }`}
          >
            {"corto" in solapa ? (
              <>
                <span className="sm:hidden">{solapa.corto}</span>
                <span className="hidden sm:inline">{solapa.nombre}</span>
              </>
            ) : (
              solapa.nombre
            )}
            {cantidad !== undefined && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                  actual
                    ? "bg-white/20 text-white"
                    : llamativa
                      ? "bg-piel-burgundy text-white"
                      : "bg-piel-navy/8 text-piel-navy/60"
                }`}
              >
                {cantidad}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export default async function PanelDonacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; periodo?: string; desde?: string; hasta?: string }>;
}) {
  const { tab, periodo, desde, hasta } = await searchParams;
  const solapa: Solapa = SOLAPAS.some((s) => s.clave === tab) ? (tab as Solapa) : "resumen";
  // Período del resumen: un mes (?periodo=AAAA-MM) o un rango (?periodo=rango&desde=&hasta=).
  const filtroResumen: FiltroFecha =
    periodo === "rango"
      ? { mes: "rango", desde: desde ?? "", hasta: hasta ?? "" }
      : { mes: esMes(periodo) ? periodo : "", desde: "", hasta: "" };
  const rangoResumen = rangoDelFiltro(filtroResumen);

  const demo = isDemoMode();
  if (!demo && !isDonationsDbConfigured()) {
    return (
      <>
        <PanelHeader eyebrow="Tablero" title="Donaciones" />
        <Aviso titulo="Falta conectar la base de datos">
          Falta cargar <code>DATABASE_URL</code> en las variables del App Service de Azure
          (Configuración → Variables de entorno) y reiniciar la app. El detalle está en{" "}
          <code>HANDOFF.md</code>.
        </Aviso>
      </>
    );
  }

  let donaciones: Donacion[] = [];
  let suscripciones: Suscripcion[] = [];
  let transferencias: Transferencia[] = [];
  let resumen: ResumenDonaciones = {
    totalAprobadoMes: 0,
    cantidadAprobadaMes: 0,
    totalAprobadoHistorico: 0,
    cantidadPendiente: 0,
    suscripcionesActivas: 0,
    aporteMensualActivo: 0,
  };
  let stats: EstadisticasDonaciones = {
    meses: [],
    porEstado: [],
    porMedio: [],
    suscripcionesPorEstado: [],
  };
  let agradecidos: Record<string, string> = {};
  let error: string | null = null;

  if (demo) {
    ({ donaciones, suscripciones, transferencias, resumen, estadisticas: stats } = demoData());
    agradecidos = demoAgradecidos();
  } else try {
    [donaciones, suscripciones, transferencias, resumen, stats, agradecidos] = await Promise.all([
      listarDonaciones(),
      listarSuscripciones(),
      listarTransferencias(),
      obtenerResumen(),
      obtenerEstadisticas(),
      listarAgradecidos(),
    ]);
  } catch (caught) {
    console.error("[panel] error leyendo donaciones", caught);
    error =
      "No se pudo leer la base de datos. Revisá DATABASE_URL en el App Service y que el firewall de la base permita la conexión desde Azure.";
  }

  // Solo hace falta en la solapa de transferencias: dice a qué cuenta llegan.
  let cuentaDestino = "";
  if (solapa === "transferencias") {
    const { banco } = await getDonarConfigAdmin();
    cuentaDestino = [banco.banco, banco.alias || (banco.cbu && `CBU ${banco.cbu}`)].filter(Boolean).join(" · ");
  }

  // Donantes nuevos: se calculan con lo ya leído (ver nuevos.ts). En demo, los
  // datos de ejemplo son de las últimas semanas: se cuentan desde hace 60 días.
  const hoy = diaLocal(new Date());
  const nuevos: NuevoDonante[] = calcularNuevosDonantes({
    donaciones,
    transferencias,
    agradecidos,
    hoy,
    ...(demo ? { corte: sumarDias(hoy, -DEMO_CORTE_DIAS) } : {}),
  });
  const marcas = marcasDeNuevos(nuevos);
  const sinAgradecer = nuevos.filter((n) => n.agradecidoEn === null).length;

  const totalesMes = stats.meses.map((m) => m.unica + m.mensual);
  const mesAnterior = totalesMes.length >= 2 ? totalesMes[totalesMes.length - 2] : 0;
  const ticketPromedio =
    resumen.cantidadAprobadaMes > 0 ? resumen.totalAprobadoMes / resumen.cantidadAprobadaMes : 0;
  const anual = totalesMes.reduce((a, b) => a + b, 0);

  const notaCantidad = (n: number) => `${n} ${n === 1 ? "donación aprobada" : "donaciones aprobadas"}`;
  let columnas = stats.meses.map((m) => ({
    label: mesCorto.format(fechaDeMes(m.mes)).replace(".", ""),
    fullLabel: mesLargo.format(fechaDeMes(m.mes)),
    values: [m.unica, m.mensual],
    note: notaCantidad(m.cantidad),
  }));
  let altas = stats.meses.map((m) => ({
    label: mesCorto.format(fechaDeMes(m.mes)).replace(".", ""),
    fullLabel: mesLargo.format(fechaDeMes(m.mes)),
    values: [m.altasSuscripcion],
  }));

  // Lo que muestra el resumen: por defecto, este mes y los últimos 12; con un
  // período elegido, todo se calcula para ese período.
  const meses = solapa === "resumen" ? mesesConDatos([
    ...donaciones.map((d) => diaLocal(d.creado_en)),
    ...suscripciones.map((s) => diaLocal(s.creado_en)),
    ...transferencias.map((t) => t.fecha),
  ]) : [];
  const vista = {
    titulo: "Recaudado este mes",
    total: resumen.totalAprobadoMes,
    anterior: mesAnterior,
    nombreAnterior: "el mes anterior",
    pieEtiqueta: "Últimos 12 meses",
    pieValor: anual,
    tendencia: totalesMes,
    cantidad: resumen.cantidadAprobadaMes,
    cantidadEtiqueta: "Donaciones este mes",
    cantidadPista: "Aprobadas",
    promedio: ticketPromedio,
    promedioPista: "Este mes",
    cuartaEtiqueta: "Total histórico",
    cuartaValor: pesos.format(resumen.totalAprobadoHistorico),
    cuartaPista: `${resumen.cantidadPendiente} ${resumen.cantidadPendiente === 1 ? "pago pendiente" : "pagos pendientes"}`,
    graficoTitulo: "Recaudación de los últimos 12 meses",
    graficoEtiquetas: 1,
    porMedio: stats.porMedio,
    porEstado: stats.porEstado,
    estadoSubtitulo: "Todas las registradas",
    suscripcionesPorEstado: stats.suscripcionesPorEstado,
    aportesSubtitulo: "Personas suscriptas, por estado",
    altasSubtitulo: "Altas por mes",
    altasEtiquetas: 3,
    periodo: "Mes",
  };

  if (solapa === "resumen" && rangoResumen) {
    const r = resumenDelPeriodo(rangoResumen, donaciones, transferencias, suscripciones);
    const etiqueta = etiquetaRango(r.rango);
    const cada = Math.max(1, Math.ceil(r.tramos.length / (r.porDia ? 8 : 12)));
    columnas = r.tramos.map((t) => ({
      label: t.label,
      fullLabel: t.fullLabel,
      values: [t.unica, t.mensual],
      note: notaCantidad(t.cantidad),
    }));
    altas = r.tramos.map((t) => ({ label: t.label, fullLabel: t.fullLabel, values: [t.altas] }));
    Object.assign(vista, {
      titulo: `Recaudado ${etiqueta}`,
      total: r.total,
      anterior: r.totalAnterior,
      nombreAnterior: r.nombreAnterior,
      pieEtiqueta: "Total histórico",
      pieValor: resumen.totalAprobadoHistorico,
      tendencia: r.tramos.map((t) => t.unica + t.mensual),
      cantidad: r.cantidad,
      cantidadEtiqueta: "Donaciones del período",
      cantidadPista: r.pendientes
        ? `Aprobadas · ${r.pendientes} ${r.pendientes === 1 ? "pendiente" : "pendientes"}`
        : "Aprobadas",
      promedio: r.cantidad > 0 ? r.total / r.cantidad : 0,
      promedioPista: "En el período",
      cuartaEtiqueta: "Nuevos aportes mensuales",
      cuartaValor: String(r.altas),
      cuartaPista: r.altas ? `Suman ${pesos.format(r.montoAltas)} por mes` : "Ninguno en el período",
      graficoTitulo: `Recaudación ${r.porDia ? "por día" : "por mes"}, ${etiqueta}`,
      graficoEtiquetas: cada,
      porMedio: r.porMedio,
      porEstado: r.porEstado,
      estadoSubtitulo: `Registradas ${etiqueta}`,
      suscripcionesPorEstado: r.altasPorEstado,
      aportesSubtitulo: "Dados de alta en el período, por estado actual",
      altasSubtitulo: r.porDia ? "Altas por día" : "Altas por mes",
      altasEtiquetas: Math.max(cada, r.porDia ? 3 : 1),
      periodo: r.porDia ? "Día" : "Mes",
    });
  }

  return (
    <>
      <PanelHeader eyebrow="Tablero" title="Donaciones" actions={<RecargarDatos />} />

      {demo && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/80 px-5 py-4 text-sm text-amber-900 backdrop-blur">
          <span aria-hidden className="text-lg leading-none">⚠</span>
          <p>
            <strong>Datos de ejemplo.</strong> Estás en desarrollo y sin <code>DATABASE_URL</code>:
            el tablero muestra datos inventados para ver el diseño. En producción se ven las
            donaciones reales.
          </p>
        </div>
      )}

      {!demo && !isMercadoPagoConfigured() && (
        <Aviso titulo="Mercado Pago todavía no está habilitado">
          Falta cargar <code>MP_ACCESS_TOKEN</code> y <code>MP_WEBHOOK_SECRET</code> en las
          variables de entorno del proyecto. Mientras tanto, la página de Donar muestra solo la
          transferencia bancaria.
        </Aviso>
      )}

      {error ? (
        <Aviso titulo="Error de conexión">{error}</Aviso>
      ) : (
        <>
          <Solapas
            activa={solapa}
            cantidades={{
              donaciones: donaciones.length,
              aportes: suscripciones.length,
              transferencias: transferencias.length,
              nuevos: sinAgradecer,
            }}
            destacada="nuevos"
          />

          {solapa === "resumen" && (
            <>
              <PeriodoResumen
                key={JSON.stringify(filtroResumen)}
                inicial={filtroResumen}
                meses={meses}
              />

              {/* Cifra principal + indicadores */}
              <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <section className="glass-dark relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-piel-navy/90 via-piel-navy/80 to-[#2b74b6]/70 p-6 text-white sm:p-8">
                  <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#c2477a]/30 blur-3xl" />
                  <div aria-hidden className="pointer-events-none absolute -bottom-28 left-10 h-64 w-64 rounded-full bg-piel-blue-soft/25 blur-3xl" />
                  <div className="relative">
                    <p className="text-sm font-medium text-white/70">{vista.titulo}</p>
                    <p className="mt-2 text-5xl font-semibold tracking-tight sm:text-6xl">
                      {pesos.format(vista.total)}
                    </p>
                    <div className="mt-4">
                      <Delta actual={vista.total} anterior={vista.anterior} nombre={vista.nombreAnterior} />
                    </div>
                    <div className="mt-8 flex items-end justify-between gap-6">
                      <div>
                        <p className="text-xs text-white/55">{vista.pieEtiqueta}</p>
                        <p className="text-lg font-semibold">{pesos.format(vista.pieValor)}</p>
                      </div>
                      <Sparkline values={vista.tendencia} className="h-14 w-full max-w-xs" />
                    </div>
                  </div>
                </section>

                <ul className="grid grid-cols-2 gap-4">
                  <StatTile label={vista.cantidadEtiqueta} value={String(vista.cantidad)} hint={vista.cantidadPista} />
                  <StatTile label="Donación promedio" value={pesos.format(vista.promedio)} hint={vista.promedioPista} />
                  <StatTile
                    label="Aportes mensuales activos"
                    value={String(resumen.suscripcionesActivas)}
                    hint={`Suman ${pesos.format(resumen.aporteMensualActivo)} por mes`}
                  />
                  <StatTile label={vista.cuartaEtiqueta} value={vista.cuartaValor} hint={vista.cuartaPista} />
                </ul>
              </div>

              {/* Recaudación en el tiempo + medios de pago */}
              <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <Card
                  title={vista.graficoTitulo}
                  subtitle="Pagos aprobados y transferencias cargadas, en pesos"
                >
                  <ColumnChart
                    data={columnas}
                    series={[
                      { name: "Donación única", color: SERIES.unica },
                      { name: "Aporte mensual", color: SERIES.mensual },
                    ]}
                    labelEvery={vista.graficoEtiquetas}
                    periodLabel={vista.periodo}
                  />
                </Card>
                <Card title="Cómo pagan" subtitle="Monto aprobado por medio de pago, con las transferencias">
                  <HorizontalBars
                    rows={vista.porMedio.slice(0, 7).map((m) => ({
                      label: nombreMedio(m.clave),
                      note: `${m.cantidad} ${m.cantidad === 1 ? "pago" : "pagos"}`,
                      value: m.monto,
                    }))}
                  />
                </Card>
              </div>

              {/* Estados */}
              <div className="mt-4 grid gap-4 lg:grid-cols-3">
                <Card title="Estado de las donaciones" subtitle={vista.estadoSubtitulo}>
                  <SegmentedBar
                    parts={partes(ESTADOS_DONACION, vista.porEstado, true)}
                    unit={["donación", "donaciones"]}
                  />
                </Card>
                <Card title="Aportes mensuales" subtitle={vista.aportesSubtitulo}>
                  <SegmentedBar
                    parts={partes(ESTADOS_SUSCRIPCION, vista.suscripcionesPorEstado, false)}
                    unit={["aporte", "aportes"]}
                  />
                </Card>
                <Card title="Nuevos aportes mensuales" subtitle={vista.altasSubtitulo}>
                  <ColumnChart
                    data={altas}
                    series={[{ name: "Altas", color: SERIES.mensual }]}
                    unit={["alta", "altas"]}
                    height="h-36"
                    labelEvery={vista.altasEtiquetas}
                    periodLabel={vista.periodo}
                    totalLabel="Altas"
                  />
                </Card>
              </div>
            </>
          )}

          {solapa === "donaciones" && (
            <>
              <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-piel-navy">Donaciones</h2>
                  <p className="mt-1 text-sm text-piel-text/70">
                    Cada pago registrado: quién donó, cuánto y con qué medio.
                  </p>
                </div>
                <ExportarExcel donaciones={donaciones} suscripciones={suscripciones} transferencias={transferencias} />
              </div>

              <TablaDonaciones donaciones={donaciones} marcas={marcas} />

              <p className="mt-4 text-xs text-piel-text/60">
                Se muestran todas las donaciones registradas. El estado lo confirma Mercado Pago: una
                donación puede quedar <strong>pendiente</strong> si se eligió efectivo o
                transferencia, y pasa a <strong>aprobada</strong> cuando se acredita. Cada cobro de un
                aporte mensual aparece como una fila más.
              </p>
            </>
          )}

          {solapa === "aportes" && (
            <>
              <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-piel-navy">Aportes mensuales</h2>
                  <p className="mt-1 max-w-2xl text-sm text-piel-text/70">
                    Quién tiene un aporte mensual y en qué estado está. La baja la hace la persona desde
                    su cuenta de Mercado Pago (o PIEL, desde el panel de Mercado Pago), y acá se
                    actualiza sola.
                  </p>
                </div>
                <ExportarExcel donaciones={donaciones} suscripciones={suscripciones} transferencias={transferencias} />
              </div>

              <TablaAportes suscripciones={suscripciones} marcas={marcas} />
            </>
          )}

          {solapa === "transferencias" && (
            <>
              <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-piel-navy">Transferencias</h2>
                  <p className="mt-1 max-w-2xl text-sm text-piel-text/70">
                    Las transferencias que llegan a la cuenta bancaria de PIEL. Mercado Pago no se
                    entera de estas, así que se cargan a mano: cada una se suma al resumen como una
                    donación aprobada, con medio de pago <strong>Transferencia bancaria</strong>.
                  </p>
                </div>
                <ExportarExcel donaciones={donaciones} suscripciones={suscripciones} transferencias={transferencias} />
              </div>

              <Transferencias transferencias={transferencias} cuentaDestino={cuentaDestino} marcas={marcas} />
            </>
          )}

          {solapa === "nuevos" && (
            <>
              <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-piel-navy">Nuevos donantes</h2>
                  <p className="mt-1 max-w-2xl text-sm text-piel-text/70">
                    Las personas que donaron por primera vez, para escribirles y agradecerles. Cuando le
                    escribas a alguien, tocá <strong>Ya le agradecí</strong>: así nadie recibe dos mails. Cada
                    donante aparece acá durante {DIAS_NUEVO} días desde su primer aporte, y en las otras
                    tablas lleva el tag <strong>Nuevo</strong>.
                  </p>
                </div>
                <ExportarExcel
                  donaciones={donaciones}
                  suscripciones={suscripciones}
                  transferencias={transferencias}
                  nuevos={nuevos}
                />
              </div>

              <TablaNuevosDonantes nuevos={nuevos} dias={DIAS_NUEVO} />

              <p className="mt-4 text-xs text-piel-text/60">
                Cuenta el primer pago aprobado de cada persona, sea una donación única, el primer cobro de
                un aporte mensual o una transferencia cargada a mano. Se la reconoce por el email (o, en
                las transferencias sin email, por el DNI/CUIT o el nombre). Se cuentan desde el 15 dic 2026,
                cuando se sumó esta sección: el historial de Mercado Pago empieza en dic. 2025, así que
                quien donó antes de esa fecha y vuelve a donar ahora puede aparecer como nuevo.
              </p>
            </>
          )}
        </>
      )}
    </>
  );
}
