import type { EstadoDonacion, EstadoSuscripcion } from "@/lib/donaciones/db";

/**
 * Formatos y etiquetas de donaciones compartidos entre la página del panel
 * (servidor) y las tablas con filtros (cliente). Solo constantes y funciones
 * puras: nada de acá toca la base.
 */

export const pesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});

// Siempre en hora de Argentina: la tabla se arma en el servidor (Azure, en UTC)
// y en el navegador, y las dos tienen que mostrar lo mismo.
const ZONA = "America/Argentina/Buenos_Aires";

const partesDeFecha = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: ZONA,
});

/** "15 dic 2026": la fecha de las tablas (es-AR solo daría "15 de dic de 2026"). */
export const fechaCorta = (valor: Date) => {
  const partes = Object.fromEntries(partesDeFecha.formatToParts(valor).map((p) => [p.type, p.value]));
  return `${partes.day} ${partes.month.replace(".", "")} ${partes.year}`;
};

const diaIso = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: ZONA,
});

/** "2026-12-15": el día en Argentina de un instante, para filtrar por fecha. */
export const diaLocal = (valor: Date | string) => {
  const p = Object.fromEntries(diaIso.formatToParts(new Date(valor)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};

/** "18:05": la hora de las tablas, en 24 horas. */
export const hora24 = new Intl.DateTimeFormat("es-AR", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: ZONA,
});

export const ESTADO_ESTILO: Record<EstadoDonacion, string> = {
  aprobada: "bg-green-100/80 text-green-800 ring-green-600/15",
  pendiente: "bg-amber-100/80 text-amber-800 ring-amber-600/15",
  rechazada: "bg-red-100/80 text-red-800 ring-red-600/15",
  devuelta: "bg-slate-200/80 text-slate-700 ring-slate-500/15",
};

export const SUSCRIPCION_ESTILO: Record<EstadoSuscripcion, string> = {
  activa: "bg-green-100/80 text-green-800 ring-green-600/15",
  pendiente: "bg-amber-100/80 text-amber-800 ring-amber-600/15",
  pausada: "bg-slate-200/80 text-slate-700 ring-slate-500/15",
  cancelada: "bg-red-100/80 text-red-800 ring-red-600/15",
};

/** Nombres legibles de los `payment_method_id` de Mercado Pago más comunes. */
const MEDIOS: Record<string, string> = {
  account_money: "Dinero en cuenta de MP",
  visa: "Visa crédito",
  master: "Mastercard crédito",
  amex: "American Express",
  naranja: "Naranja",
  cabal: "Cabal crédito",
  debvisa: "Visa débito",
  debmaster: "Mastercard débito",
  debcabal: "Cabal débito",
  maestro: "Maestro",
  rapipago: "Rapipago",
  pagofacil: "Pago Fácil",
  cvu: "Transferencia (CVU)",
  bank_transfer: "Transferencia",
  transferencia: "Transferencia bancaria",
  sin_dato: "Sin dato",
};
export const nombreMedio = (clave: string) =>
  MEDIOS[clave] ?? clave.charAt(0).toUpperCase() + clave.slice(1).replace(/_/g, " ");

export const modalidad = (frecuencia: string) => (frecuencia === "mensual" ? "Cobro mensual" : "Única");
