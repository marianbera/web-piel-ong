import type { Agrupado, Donacion, Suscripcion, Transferencia } from "@/lib/donaciones/db";
import { diaLocal } from "@/lib/donaciones/formato";
import {
  diasEntre,
  fechaDeDia,
  nombreMes,
  rangoDelMes,
  sumarDias,
  ultimoDiaDelMes,
  type Rango,
} from "@/lib/donaciones/periodo";
import { MEDIO_TRANSFERENCIA } from "@/lib/donaciones/transferencias";

/**
 * El resumen del panel para un período elegido (un mes o un rango de días).
 * Se calcula con las mismas listas que muestran las tablas, así lo que dice el
 * resumen coincide con lo que se ve al filtrar la tabla por las mismas fechas.
 * Los días son de Argentina.
 */

export interface TramoPeriodo {
  /** Etiqueta corta para el eje ("15" o "dic"). */
  label: string;
  /** Etiqueta completa ("15 dic 2026" o "Diciembre 2026"). */
  fullLabel: string;
  unica: number;
  mensual: number;
  cantidad: number;
  altas: number;
}

export interface ResumenPeriodo {
  /** El rango ya cerrado: con los dos extremos. */
  rango: Rango;
  /** Si los tramos del gráfico son días (rangos cortos) o meses. */
  porDia: boolean;
  total: number;
  cantidad: number;
  pendientes: number;
  /** Recaudado en el período anterior de igual largo (o el mes anterior). */
  totalAnterior: number;
  /** "el mes anterior" o "los 30 días anteriores". */
  nombreAnterior: string;
  tramos: TramoPeriodo[];
  porEstado: Agrupado[];
  porMedio: Agrupado[];
  /** Aportes mensuales dados de alta en el período, por estado actual. */
  altasPorEstado: Agrupado[];
  altas: number;
  /** Lo que suman por mes los aportes dados de alta en el período. */
  montoAltas: number;
}

/** Hasta dos meses se ve día por día; más largo, mes por mes. */
const MAXIMO_DIAS_POR_DIA = 62;

const mesCorto = new Intl.DateTimeFormat("es-AR", { month: "short", timeZone: "UTC" });

interface Pago {
  dia: string;
  monto: number;
  frecuencia: string;
  medio: string;
}

function agrupar<T>(filas: T[], clave: (fila: T) => string, monto: (fila: T) => number): Agrupado[] {
  const mapa = new Map<string, Agrupado>();
  for (const fila of filas) {
    const k = clave(fila);
    const actual = mapa.get(k) ?? { clave: k, cantidad: 0, monto: 0 };
    actual.cantidad += 1;
    actual.monto += monto(fila);
    mapa.set(k, actual);
  }
  return [...mapa.values()].sort((a, b) => b.monto - a.monto);
}

export function resumenDelPeriodo(
  rangoElegido: Rango,
  donaciones: Donacion[],
  transferencias: Transferencia[],
  suscripciones: Suscripcion[]
): ResumenPeriodo {
  const hoy = diaLocal(new Date());
  const donacionesConDia = donaciones.map((d) => ({ d, dia: diaLocal(d.creado_en) }));
  const altasConDia = suscripciones.map((s) => ({ s, dia: diaLocal(s.creado_en) }));

  const pagos: Pago[] = [
    ...donacionesConDia
      .filter(({ d }) => d.estado === "aprobada")
      .map(({ d, dia }) => ({
        dia,
        monto: Number(d.monto),
        frecuencia: d.frecuencia,
        medio: d.metodo_pago || "sin_dato",
      })),
    ...transferencias.map((t) => ({
      dia: t.fecha,
      monto: Number(t.monto),
      frecuencia: t.frecuencia,
      medio: MEDIO_TRANSFERENCIA,
    })),
  ];

  // Un extremo abierto se cierra con el primer dato que haya, o con hoy.
  const primerDia = [...pagos.map((p) => p.dia), ...altasConDia.map((a) => a.dia)].sort()[0] ?? hoy;
  const hasta = rangoElegido.hasta || [hoy, rangoElegido.desde].sort().reverse()[0];
  const desde = rangoElegido.desde || [primerDia, hasta].sort()[0];
  const rango = { desde, hasta };
  const dentro = (dia: string) => dia >= desde && dia <= hasta;

  // Período anterior: si es un mes entero, el mes anterior; si no, los N días previos.
  const mes = desde.slice(0, 7);
  const esMesEntero = desde === `${mes}-01` && hasta === ultimoDiaDelMes(mes);
  const largo = diasEntre(desde, hasta);
  const anterior = esMesEntero ? rangoDelMes(sumarDias(desde, -1).slice(0, 7)) : { desde: sumarDias(desde, -largo), hasta: sumarDias(desde, -1) };
  const nombreAnterior = esMesEntero ? "el mes anterior" : largo === 1 ? "el día anterior" : `los ${largo} días anteriores`;

  const pagosDelPeriodo = pagos.filter((p) => dentro(p.dia));
  const donacionesDelPeriodo = donacionesConDia.filter(({ dia }) => dentro(dia));
  const altasDelPeriodo = altasConDia.filter(({ dia }) => dentro(dia));

  // Tramos del gráfico: todos los días (o meses) del rango, aunque estén vacíos.
  const porDia = largo <= MAXIMO_DIAS_POR_DIA;
  const claveDeTramo = (dia: string) => (porDia ? dia : dia.slice(0, 7));
  const tramos = new Map<string, TramoPeriodo>();
  for (let dia = desde; dia <= hasta; dia = sumarDias(dia, 1)) {
    const clave = claveDeTramo(dia);
    if (tramos.has(clave)) continue;
    tramos.set(clave, {
      label: porDia ? String(Number(dia.slice(8))) : mesCorto.format(new Date(`${dia}T12:00:00Z`)).replace(".", ""),
      fullLabel: porDia ? fechaDeDia(dia) : nombreMes(clave),
      unica: 0,
      mensual: 0,
      cantidad: 0,
      altas: 0,
    });
  }
  for (const pago of pagosDelPeriodo) {
    const tramo = tramos.get(claveDeTramo(pago.dia))!;
    if (pago.frecuencia === "mensual") tramo.mensual += pago.monto;
    else tramo.unica += pago.monto;
    tramo.cantidad += 1;
  }
  for (const { dia } of altasDelPeriodo) tramos.get(claveDeTramo(dia))!.altas += 1;

  const suma = (filas: { monto: number }[]) => filas.reduce((total, f) => total + f.monto, 0);

  return {
    rango,
    porDia,
    total: suma(pagosDelPeriodo),
    cantidad: pagosDelPeriodo.length,
    pendientes: donacionesDelPeriodo.filter(({ d }) => d.estado === "pendiente").length,
    totalAnterior: suma(pagos.filter((p) => p.dia >= anterior.desde && p.dia <= anterior.hasta)),
    nombreAnterior,
    tramos: [...tramos.values()],
    porEstado: agrupar(
      [
        ...donacionesDelPeriodo.map(({ d }) => ({ estado: d.estado as string, monto: Number(d.monto) })),
        ...transferencias.filter((t) => dentro(t.fecha)).map((t) => ({ estado: "aprobada", monto: Number(t.monto) })),
      ],
      (f) => f.estado,
      (f) => f.monto
    ),
    porMedio: agrupar(pagosDelPeriodo, (p) => p.medio, (p) => p.monto),
    altasPorEstado: agrupar(altasDelPeriodo, ({ s }) => s.estado, ({ s }) => Number(s.monto)),
    altas: altasDelPeriodo.length,
    montoAltas: altasDelPeriodo.reduce((total, { s }) => total + Number(s.monto), 0),
  };
}
