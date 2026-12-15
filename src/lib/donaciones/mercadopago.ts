import { Invoice, MercadoPagoConfig, Payment, PreApproval, Preference } from "mercadopago";
import type { EstadoDonacion, EstadoSuscripcion } from "@/lib/donaciones/db";

/**
 * Integración con Mercado Pago:
 * - **Checkout Pro** para la donación por única vez.
 * - **Suscripciones** (preapproval sin plan) para el aporte mensual.
 *
 * Toda la integración está detrás de `MP_ACCESS_TOKEN`: mientras esa variable no
 * exista, `isMercadoPagoConfigured()` devuelve false y la página de Donar muestra
 * solo la transferencia bancaria, sin botones muertos.
 *
 * TODO(PIEL): faltan las credenciales de la cuenta de Mercado Pago de la asociación.
 * Ver `MERCADOPAGO-PIEL.md` para el paso a paso.
 */

export function isMercadoPagoConfigured() {
  return Boolean(process.env.MP_ACCESS_TOKEN);
}

function client() {
  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    throw new Error(
      "Falta MP_ACCESS_TOKEN. Cargá las credenciales de Mercado Pago en las variables de entorno del proyecto."
    );
  }
  // 5 s de timeout: si MP tarda más, preferimos fallar rápido y avisarle a la
  // persona, en vez de dejarla mirando un botón que no responde.
  return new MercadoPagoConfig({ accessToken, options: { timeout: 5000 } });
}

/** Traduce el estado de Mercado Pago al nuestro. */
export function mapearEstado(mpStatus: string): EstadoDonacion {
  switch (mpStatus) {
    case "approved":
    case "authorized":
      return "aprobada";
    case "refunded":
    case "charged_back":
      return "devuelta";
    case "rejected":
    case "cancelled":
      return "rechazada";
    default:
      // in_process, pending, in_mediation…
      return "pendiente";
  }
}

interface CrearPreferenciaArgs {
  nombre: string;
  email: string;
  monto: number;
  referencia: string;
  siteUrl: string;
}

/**
 * Crea la preferencia de pago y devuelve la URL del checkout de Mercado Pago.
 *
 * `external_reference` es nuestro identificador: MP lo devuelve tal cual en el
 * webhook, y es lo que nos permite unir el pago con la donación que registramos
 * antes de la redirección.
 */
export async function crearPreferencia({
  nombre,
  email,
  monto,
  referencia,
  siteUrl,
}: CrearPreferenciaArgs): Promise<string> {
  const preference = new Preference(client());

  const resultado = await preference.create({
    body: {
      items: [
        {
          id: referencia,
          title: "Donación a Asociación PIEL",
          description: "Aporte para el tratamiento integral de fisuras labio-alvéolo-palatinas",
          quantity: 1,
          unit_price: monto,
          currency_id: "ARS",
        },
      ],
      payer: { name: nombre, email },
      external_reference: referencia,
      statement_descriptor: "ASOC PIEL",
      back_urls: {
        success: `${siteUrl}/se-parte/donar/gracias?estado=aprobada`,
        pending: `${siteUrl}/se-parte/donar/gracias?estado=pendiente`,
        failure: `${siteUrl}/se-parte/donar/gracias?estado=rechazada`,
      },
      auto_return: "approved",
      notification_url: `${siteUrl}/api/donations/webhook`,
    },
  });

  const url = resultado.init_point ?? resultado.sandbox_init_point;
  if (!url) throw new Error("Mercado Pago no devolvió una URL de checkout.");
  return url;
}

/** Trae un pago por id, para saber en qué terminó. */
export async function obtenerPago(paymentId: string) {
  return new Payment(client()).get({ id: paymentId });
}

/* ── Aporte mensual (Suscripciones) ───────────────────────────────────────── */

/** Traduce el estado de una suscripción de Mercado Pago al nuestro. */
export function mapearEstadoSuscripcion(mpStatus: string): EstadoSuscripcion {
  switch (mpStatus) {
    case "authorized":
      return "activa";
    case "paused":
      return "pausada";
    case "cancelled":
      return "cancelada";
    default:
      return "pendiente";
  }
}

/**
 * Fecha de fin de un aporte de `meses` meses: hoy + `meses` meses − 1 día.
 *
 * El primer cobro sale al autorizar y los siguientes, el mismo día de cada mes.
 * Con la fecha de fin un día antes de cumplirse los `meses`, entran exactamente
 * `meses` cobros (siempre que la persona autorice dentro del primer mes, que es
 * lo normal: se autoriza en el momento).
 *
 * Si el mes de destino no tiene ese día (un 31 de agosto + 6 meses), se usa su último
 * día: sumar meses "a lo JavaScript" pasaría al 3 de marzo y entraría un cobro de más.
 */
export function fechaFinSuscripcion(meses: number, desde = new Date()): Date {
  const fin = new Date(desde);
  const dia = fin.getDate();
  fin.setDate(1);
  fin.setMonth(fin.getMonth() + meses);
  const ultimoDiaDelMes = new Date(fin.getFullYear(), fin.getMonth() + 1, 0).getDate();
  fin.setDate(Math.min(dia, ultimoDiaDelMes));
  fin.setDate(fin.getDate() - 1);
  return fin;
}

interface CrearSuscripcionArgs {
  email: string;
  monto: number;
  referencia: string;
  /** Fecha de fin, para un aporte de duración fija. `null` = sin fecha de fin. */
  fin: Date | null;
  siteUrl: string;
}

/**
 * Crea la suscripción mensual y devuelve la URL donde la persona la autoriza.
 *
 * Es una suscripción "sin plan" (`preapproval` con el Access Token), con uno de
 * los montos fijos que se editan en `/panel/donar`. Se crea en estado `pending` y la
 * persona la confirma en Mercado Pago, con su cuenta, que es donde después puede
 * cancelarla. El primer cobro sale al autorizarla y los siguientes, cada mes,
 * hasta `end_date` si el aporte tiene duración.
 *
 * A diferencia de la preferencia, la suscripción no acepta `notification_url`:
 * los avisos llegan al webhook configurado en la aplicación de Mercado Pago
 * (ver MERCADOPAGO-PIEL.md).
 *
 * TODO(PIEL): si en el futuro PIEL quiere que las suscripciones nuevas entren en
 * sus planes PADRINAZGO ya creados en Mercado Pago, hacen falta los links (o los
 * `preapproval_plan_id`) de esos planes. Dos caminos:
 *  - Redirigir al link del plan (`mercadopago.com.ar/subscriptions/checkout?preapproval_plan_id=…`):
 *    no usa el Access Token, pero el monto y la duración los fija el plan, y la
 *    persona no pasa por nuestro formulario.
 *  - Crear el preapproval por API con `preapproval_plan_id`: MP exige además
 *    `card_token_id`, o sea tomar la tarjeta en el sitio con el SDK de JavaScript
 *    de MP, y ahí sí hace falta la Public Key.
 */
export async function crearSuscripcion({
  email,
  monto,
  referencia,
  fin,
  siteUrl,
}: CrearSuscripcionArgs): Promise<string> {
  const resultado = await new PreApproval(client()).create({
    body: {
      reason: "Aporte mensual a Asociación PIEL",
      external_reference: referencia,
      payer_email: email,
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        transaction_amount: monto,
        currency_id: "ARS",
        ...(fin ? { end_date: fin.toISOString() } : {}),
      },
      back_url: `${siteUrl}/se-parte/donar/gracias?modalidad=mensual`,
      status: "pending",
    },
  });

  if (!resultado.init_point) {
    throw new Error("Mercado Pago no devolvió una URL para autorizar la suscripción.");
  }
  return resultado.init_point;
}

/** Trae una suscripción por id, para saber en qué estado está. */
export async function obtenerSuscripcion(preapprovalId: string) {
  return new PreApproval(client()).get({ id: preapprovalId });
}

/** Trae un cobro mensual de una suscripción (notificación `subscription_authorized_payment`). */
export async function obtenerCobroSuscripcion(authorizedPaymentId: string) {
  return new Invoice(client()).get({ id: authorizedPaymentId });
}

/**
 * Datos de suscripción que trae un pago, si es un cobro mensual.
 *
 * Mercado Pago avisa cada cobro mensual dos veces: como `payment` y como
 * `subscription_authorized_payment`. Los dos caminos terminan en la misma fila
 * (se identifica por el id del pago), así que no se duplica; pero el camino de
 * `payment` necesita saber que no es una donación única. El webhook además lo
 * cruza con nuestra tabla de suscripciones, por si MP no manda estos campos.
 */
export function suscripcionDelPago(pago: Awaited<ReturnType<typeof obtenerPago>>) {
  const preapprovalId = pago.point_of_interaction?.transaction_data?.subscription_id ?? null;
  return {
    preapprovalId,
    esRecurrente: Boolean(preapprovalId) || pago.operation_type === "recurring_payment",
  };
}

/* ── Suscripciones de Mercado Pago → nuestra tabla ────────────────────────── */

/** "JUAN PÉREZ" → "Juan Pérez" (MP manda los titulares de tarjeta en mayúsculas). */
const capitalizar = (texto: string) =>
  texto.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, sep: string, letra: string) => sep + letra.toUpperCase());

/** Une las partes de un nombre que vienen de MP; "Sin nombre" si no hay ninguna. */
export const nombreDe = (...partes: unknown[]) => {
  const nombre = partes.filter((p) => typeof p === "string" && p.trim()).join(" ").trim();
  return nombre ? capitalizar(nombre) : "Sin nombre";
};

function mesesEntre(inicio?: string, fin?: string) {
  if (!inicio || !fin) return null;
  const dias = (new Date(fin).getTime() - new Date(inicio).getTime()) / 86_400_000;
  return dias > 0 ? Math.max(1, Math.round(dias / 30.44)) : null;
}

/**
 * Lo que devuelve MP de una suscripción, con los campos que usamos. Es más laxo
 * que el tipo del SDK porque también lo usa el script de importación, que lee
 * la API directo, y porque el SDK no tipa el nombre del pagador.
 */
export interface SuscripcionMP {
  id?: string | number;
  external_reference?: string | null;
  date_created?: string;
  status?: string;
  payer_email?: string | null;
  payer_first_name?: string | null;
  payer_last_name?: string | null;
  auto_recurring?: {
    transaction_amount?: number;
    currency_id?: string;
    start_date?: string;
    end_date?: string;
  };
}

/**
 * Pasa una suscripción de MP al formato de `guardarSuscripcionDeMP`.
 * `emailAlternativo`: MP no siempre informa el email de la suscripción, pero sí
 * el de sus cobros.
 */
export function datosDeSuscripcion(s: SuscripcionMP, preapprovalId: string, emailAlternativo = "") {
  const monto = s.auto_recurring?.transaction_amount;
  return {
    preapprovalId: String(s.id ?? preapprovalId),
    referencia: s.external_reference || null,
    creadoEn: s.date_created ?? new Date().toISOString(),
    nombre: nombreDe(s.payer_first_name, s.payer_last_name),
    email: s.payer_email || emailAlternativo,
    monto: typeof monto === "number" ? monto : null,
    moneda: s.auto_recurring?.currency_id ?? "ARS",
    estado: mapearEstadoSuscripcion(s.status ?? "unknown"),
    mpStatus: s.status ?? "unknown",
    meses: mesesEntre(s.auto_recurring?.start_date, s.auto_recurring?.end_date),
    fin: s.auto_recurring?.end_date ?? null,
  };
}
