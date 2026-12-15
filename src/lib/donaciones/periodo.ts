import { diaLocal, fechaCorta } from "@/lib/donaciones/formato";

/**
 * Filtros de fecha del panel de donaciones: por mes o por rango de días.
 * Los días son texto "AAAA-MM-DD" en hora de Argentina, así se comparan como
 * strings y no se corren de día por la zona horaria del servidor.
 * Solo funciones puras: lo usan las tablas (navegador) y el resumen (servidor).
 */

/** Lo que eligió la persona: `mes` es "" (todas las fechas), "AAAA-MM" o "rango". */
export interface FiltroFecha {
  mes: string;
  desde: string;
  hasta: string;
}

export const SIN_FILTRO_FECHA: FiltroFecha = { mes: "", desde: "", hasta: "" };

/** Días incluidos, los dos extremos inclusive. Un extremo vacío es "sin límite". */
export interface Rango {
  desde: string;
  hasta: string;
}

const RE_MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const RE_DIA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const esMes = (valor: string | undefined): valor is string => Boolean(valor && RE_MES.test(valor));
export const esDia = (valor: string | undefined): valor is string => Boolean(valor && RE_DIA.test(valor));

const aFecha = (dia: string) => new Date(`${dia}T12:00:00Z`);
const aDia = (fecha: Date) => fecha.toISOString().slice(0, 10);

export const sumarDias = (dia: string, n: number) => {
  const fecha = aFecha(dia);
  fecha.setUTCDate(fecha.getUTCDate() + n);
  return aDia(fecha);
};

/** Cantidad de días de `desde` a `hasta`, los dos incluidos. */
export const diasEntre = (desde: string, hasta: string) =>
  Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / 86_400_000) + 1;

export const ultimoDiaDelMes = (mes: string) => {
  const [y, m] = mes.split("-").map(Number);
  return aDia(new Date(Date.UTC(y, m, 0, 12)));
};

export const rangoDelMes = (mes: string): Rango => ({ desde: `${mes}-01`, hasta: ultimoDiaDelMes(mes) });

/** El rango que representa un filtro, o `null` si no filtra nada. */
export function rangoDelFiltro(filtro: FiltroFecha): Rango | null {
  if (esMes(filtro.mes)) return rangoDelMes(filtro.mes);
  if (filtro.mes !== "rango") return null;
  let desde = esDia(filtro.desde) ? filtro.desde : "";
  let hasta = esDia(filtro.hasta) ? filtro.hasta : "";
  if (!desde && !hasta) return null;
  if (desde && hasta && desde > hasta) [desde, hasta] = [hasta, desde];
  return { desde, hasta };
}

export const enRango = (dia: string, rango: Rango | null) =>
  !rango || ((!rango.desde || dia >= rango.desde) && (!rango.hasta || dia <= rango.hasta));

const nombreDeMes = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-12" → "Diciembre 2026". */
export const nombreMes = (mes: string) => {
  const texto = nombreDeMes.format(aFecha(`${mes}-15`)).replace(" de ", " ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

/** "2026-12-15" → "15 dic 2026". */
export const fechaDeDia = (dia: string) => fechaCorta(aFecha(dia));

/** Meses que tienen datos (más el actual), del más nuevo al más viejo. */
export function mesesConDatos(dias: Iterable<string>): string[] {
  const meses = new Set([diaLocal(new Date()).slice(0, 7)]);
  for (const dia of dias) meses.add(dia.slice(0, 7));
  return [...meses].sort().reverse();
}

/** Cómo se lee un rango en una frase: "en diciembre 2026", "del 1 nov 2026 al 15 dic 2026". */
export function etiquetaRango(rango: Rango) {
  const mes = rango.desde.slice(0, 7);
  if (rango.desde === `${mes}-01` && rango.hasta === ultimoDiaDelMes(mes)) return `en ${nombreMes(mes).toLowerCase()}`;
  if (rango.desde && rango.hasta) {
    if (rango.desde === rango.hasta) return `el ${fechaDeDia(rango.desde)}`;
    return `del ${fechaDeDia(rango.desde)} al ${fechaDeDia(rango.hasta)}`;
  }
  if (rango.desde) return `desde el ${fechaDeDia(rango.desde)}`;
  return `hasta el ${fechaDeDia(rango.hasta)}`;
}
