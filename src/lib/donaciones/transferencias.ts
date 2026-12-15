import type { FrecuenciaDonacion } from "@/lib/donaciones/db";

/**
 * Transferencias bancarias que carga a mano el equipo de PIEL desde el panel.
 * Mercado Pago no se entera de estas: la plata llega directo a la cuenta del
 * banco, así que la única forma de que cuenten en el tablero es registrarlas.
 *
 * Solo funciones puras: las usan el formulario (cliente) y la ruta de guardado,
 * que valida con las mismas reglas.
 */

/** Clave del medio de pago con la que las transferencias entran en "Cómo pagan". */
export const MEDIO_TRANSFERENCIA = "transferencia";

export interface DatosTransferencia {
  /** Día en que se acreditó, "AAAA-MM-DD". */
  fecha: string;
  nombre: string;
  email: string;
  /** DNI o CUIT/CUIL de quien transfirió. */
  documento: string;
  monto: number;
  frecuencia: FrecuenciaDonacion;
  banco_origen: string;
  /** Número de operación o de comprobante del banco. */
  comprobante: string;
  notas: string;
}

export const MONTO_MAXIMO_TRANSFERENCIA = 100_000_000;

/** Fecha de hoy en Argentina, "AAAA-MM-DD": valor inicial del formulario. */
export const hoyEnArgentina = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());

/**
 * "15.000", "15000,50" o "$ 15.000,50" → 15000.5. Se escribe como en Argentina:
 * punto para los miles y coma para los centavos. Devuelve NaN si no es un número.
 */
export function leerMonto(texto: string): number {
  const limpio = texto.replace(/[$\s]/g, "").replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return Number.NaN;
  return Number(limpio);
}

const texto = (valor: unknown, largo: number) =>
  typeof valor === "string" ? valor.trim().replace(/\s+/g, " ").slice(0, largo) : "";

/** Valida y limpia lo que manda el formulario. Devuelve el problema o los datos listos para guardar. */
export function validarTransferencia(raw: unknown): { error: string } | { datos: DatosTransferencia } {
  const d = (raw ?? {}) as Record<string, unknown>;

  const fecha = typeof d.fecha === "string" ? d.fecha : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(`${fecha}T12:00:00Z`))) {
    return { error: "Cargá la fecha en que llegó la transferencia." };
  }
  if (fecha < "2000-01-01") return { error: "La fecha es demasiado vieja: revisala." };
  // Un día de margen por la diferencia horaria entre el navegador y el servidor.
  const manana = new Date(Date.now() + 36 * 3600 * 1000).toISOString().slice(0, 10);
  if (fecha > manana) return { error: "La fecha no puede ser futura." };

  const nombre = texto(d.nombre, 120);
  if (!nombre) return { error: "Cargá el nombre de quien transfirió." };

  const monto = typeof d.monto === "number" ? Math.round(d.monto * 100) / 100 : Number.NaN;
  if (!Number.isFinite(monto) || monto <= 0) return { error: "El monto tiene que ser mayor a cero." };
  if (monto > MONTO_MAXIMO_TRANSFERENCIA) return { error: "El monto es demasiado grande: revisalo." };

  const frecuencia = d.frecuencia === "mensual" ? "mensual" : "unica";

  const email = texto(d.email, 160).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "El email no es válido." };

  return {
    datos: {
      fecha,
      nombre,
      email,
      documento: texto(d.documento, 20).replace(/\s/g, ""),
      monto,
      frecuencia,
      banco_origen: texto(d.banco_origen, 80),
      comprobante: texto(d.comprobante, 60),
      notas: texto(d.notas, 500),
    },
  };
}
