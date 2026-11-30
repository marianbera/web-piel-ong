import Link from "next/link";
import {
  isDonationsDbConfigured,
  listarDonaciones,
  listarSuscripciones,
  obtenerResumen,
  type Donacion,
  type EstadoDonacion,
  type EstadoSuscripcion,
  type ResumenDonaciones,
  type Suscripcion,
} from "@/lib/donaciones/db";
import { isMercadoPagoConfigured } from "@/lib/donaciones/mercadopago";
import ExportarCsv from "@/components/panel/ExportarCsv";
import { EmptyList } from "@/components/panel/fields";
import { Notice } from "@/components/panel/Notice";
import PanelHeader from "@/components/panel/PanelHeader";
import { DONATIONS_SECTION } from "@/lib/admin/sections";

export const dynamic = "force-dynamic";

const pesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

const fecha = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Colores de estado, todos de la paleta: azul = bien, crema = en espera, burdeos = problema. */
const BIEN = "bg-piel-blue/12 text-piel-blue";
const ESPERA = "bg-piel-cream text-piel-ink/80";
const PROBLEMA = "bg-piel-burgundy/10 text-piel-burgundy";
const NEUTRO = "bg-piel-navy/8 text-piel-navy/70";

const ESTADO_ESTILO: Record<EstadoDonacion, string> = {
  aprobada: BIEN,
  pendiente: ESPERA,
  rechazada: PROBLEMA,
  devuelta: NEUTRO,
};

const SUSCRIPCION_ESTILO: Record<EstadoSuscripcion, string> = {
  activa: BIEN,
  pendiente: ESPERA,
  pausada: NEUTRO,
  cancelada: PROBLEMA,
};

const tabla = "mt-5 overflow-x-auto rounded-3xl bg-white px-2 shadow-sm ring-1 ring-piel-navy/5";
const cabecera =
  "border-b border-piel-navy/10 text-xs uppercase tracking-wide text-piel-text/60";
const fila = "border-b border-piel-navy/5 transition last:border-0 hover:bg-piel-blue-soft/10";

export default async function PanelDonacionesPage() {
  if (!isDonationsDbConfigured()) {
    return (
      <>
        <PanelHeader section={DONATIONS_SECTION} />
        <Notice title="Falta conectar la base de datos">
          Falta cargar <code>DATABASE_URL</code> en las variables del App Service de Azure
          (Configuración → Variables de entorno) y reiniciar la app. El detalle está en{" "}
          <code>HANDOFF.md</code>.
        </Notice>
      </>
    );
  }

  let donaciones: Donacion[] = [];
  let suscripciones: Suscripcion[] = [];
  let resumen: ResumenDonaciones = {
    totalAprobadoMes: 0,
    cantidadAprobadaMes: 0,
    totalAprobadoHistorico: 0,
    cantidadPendiente: 0,
    suscripcionesActivas: 0,
    aporteMensualActivo: 0,
  };
  let error: string | null = null;

  try {
    [donaciones, suscripciones, resumen] = await Promise.all([
      listarDonaciones(),
      listarSuscripciones(),
      obtenerResumen(),
    ]);
  } catch (caught) {
    console.error("[panel] error leyendo donaciones", caught);
    error =
      "No se pudo leer la base de datos. Revisá DATABASE_URL en el App Service y que el firewall de la base permita la conexión desde Azure.";
  }

  const tarjetas = [
    { label: "Recaudado este mes", value: pesos.format(resumen.totalAprobadoMes) },
    { label: "Donaciones este mes", value: String(resumen.cantidadAprobadaMes) },
    { label: "Total histórico", value: pesos.format(resumen.totalAprobadoHistorico) },
    { label: "Pendientes de pago", value: String(resumen.cantidadPendiente) },
    { label: "Aportes mensuales activos", value: String(resumen.suscripcionesActivas) },
    { label: "Suman por mes", value: pesos.format(resumen.aporteMensualActivo) },
  ];

  return (
    <>
      <PanelHeader
        section={DONATIONS_SECTION}
        actions={donaciones.length > 0 && <ExportarCsv donaciones={donaciones} />}
      />

      {!isMercadoPagoConfigured() && (
        <Notice title="Mercado Pago todavía no está habilitado">
          Falta cargar <code>MP_ACCESS_TOKEN</code> y <code>MP_WEBHOOK_SECRET</code> en las
          variables de entorno. Mientras tanto, la página de Donar no muestra el formulario.
        </Notice>
      )}

      {error ? (
        <Notice title="Error de conexión">{error}</Notice>
      ) : (
        <>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tarjetas.map((tarjeta, index) => (
              <li
                key={tarjeta.label}
                className={`rounded-3xl p-6 shadow-sm ${
                  index === 0
                    ? "bg-piel-gradient-navy text-white"
                    : "bg-white ring-1 ring-piel-navy/5"
                }`}
              >
                <p
                  className={`text-xs font-semibold uppercase tracking-wide ${
                    index === 0 ? "text-white/75" : "text-piel-burgundy"
                  }`}
                >
                  {tarjeta.label}
                </p>
                <p
                  className={`mt-2 text-3xl font-bold tabular-nums ${
                    index === 0 ? "" : "text-piel-navy"
                  }`}
                >
                  {tarjeta.value}
                </p>
              </li>
            ))}
          </ul>

          <h2 className="mt-12 text-2xl font-bold text-piel-navy">Donaciones y cobros</h2>

          {donaciones.length === 0 ? (
            <div className="mt-5">
              <EmptyList>
                Todavía no hay donaciones registradas.
                  En cuanto alguien done desde{" "}
                  <Link href="/se-parte/donar" className="font-semibold text-piel-navy underline">
                    la página de Donar
                  </Link>
                  , va a aparecer acá.
              </EmptyList>
            </div>
          ) : (
            <div className={tabla}>
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead className={cabecera}>
                  <tr>
                    <th className="px-4 py-3 font-semibold">Fecha</th>
                    <th className="px-4 py-3 font-semibold">Donante</th>
                    <th className="px-4 py-3 text-right font-semibold">Monto</th>
                    <th className="px-4 py-3 font-semibold">Modalidad</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                    <th className="px-4 py-3 font-semibold">Medio</th>
                    <th className="px-4 py-3 font-semibold">ID de pago</th>
                  </tr>
                </thead>
                <tbody>
                  {donaciones.map((donacion) => (
                    <tr key={donacion.id} className={fila}>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-piel-text/70">
                        {fecha.format(new Date(donacion.creado_en))}
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-medium text-piel-navy">{donacion.nombre}</span>
                        <span className="block text-xs text-piel-text/60">{donacion.email}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-piel-navy">
                        {pesos.format(Number(donacion.monto))}
                      </td>
                      <td className="px-4 py-3 text-piel-text/70">
                        {donacion.frecuencia === "mensual" ? "Cobro mensual" : "Única"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                            ESTADO_ESTILO[donacion.estado]
                          }`}
                        >
                          {donacion.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-piel-text/70">{donacion.metodo_pago ?? "—"}</td>
                      <td className="px-4 py-3 font-mono text-xs text-piel-text/60">
                        {donacion.mp_payment_id ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-4 text-xs text-piel-text/60">
            Se muestran las últimas 200 donaciones. El estado lo confirma Mercado Pago: una
            donación puede quedar <strong>pendiente</strong> si se eligió efectivo o
            transferencia, y pasa a <strong>aprobada</strong> cuando se acredita. Cada cobro de
            un aporte mensual aparece como una fila más.
          </p>

          <h2 className="mt-12 text-2xl font-bold text-piel-navy">Aportes mensuales</h2>
          <p className="mt-2 max-w-2xl text-sm text-piel-text/75">
            Quién tiene un aporte mensual y en qué estado está. La baja la hace la persona
            desde su cuenta de Mercado Pago (o PIEL, desde el panel de Mercado Pago), y acá se
            actualiza sola.
          </p>

          {suscripciones.length === 0 ? (
            <div className="mt-5">
              <EmptyList>
                Todavía no hay aportes mensuales. Cuando alguien done desde la página de Donar, va a
                aparecer acá.
              </EmptyList>
            </div>
          ) : (
            <div className={tabla}>
              <table className="w-full min-w-[54rem] text-left text-sm">
                <thead className={cabecera}>
                  <tr>
                    <th className="px-4 py-3 font-semibold">Alta</th>
                    <th className="px-4 py-3 font-semibold">Donante</th>
                    <th className="px-4 py-3 text-right font-semibold">Monto por mes</th>
                    <th className="px-4 py-3 font-semibold">Duración</th>
                    <th className="px-4 py-3 font-semibold">Estado</th>
                    <th className="px-4 py-3 font-semibold">ID de suscripción</th>
                  </tr>
                </thead>
                <tbody>
                  {suscripciones.map((suscripcion) => (
                    <tr key={suscripcion.id} className={fila}>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-piel-text/70">
                        {fecha.format(new Date(suscripcion.creado_en))}
                      </td>
                      <td className="px-4 py-3">
                        <span className="block font-medium text-piel-navy">{suscripcion.nombre}</span>
                        <span className="block text-xs text-piel-text/60">{suscripcion.email}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-piel-navy">
                        {pesos.format(Number(suscripcion.monto))}
                      </td>
                      {/* "Sin fecha de fin" también cubre las suscripciones hechas fuera
                          del sitio (por ejemplo, desde un plan de MP): no traen duración. */}
                      <td className="whitespace-nowrap px-4 py-3 text-piel-text/70">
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
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                            SUSCRIPCION_ESTILO[suscripcion.estado]
                          }`}
                        >
                          {suscripcion.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-piel-text/60">
                        {suscripcion.mp_preapproval_id ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
