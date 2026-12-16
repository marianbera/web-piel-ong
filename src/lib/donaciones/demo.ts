import type {
  Donacion,
  EstadisticasDonaciones,
  ResumenDonaciones,
  Suscripcion,
  Transferencia,
} from "@/lib/donaciones/db";

/**
 * Datos de ejemplo para ver el tablero de donaciones en desarrollo, sin base de
 * datos. Solo se usan con `next dev` y sin DATABASE_URL; el panel lo avisa con
 * un cartel. En producción nunca se muestran.
 */
export function isDemoMode() {
  return process.env.NODE_ENV === "development" && !process.env.DATABASE_URL;
}

/**
 * Agradecimientos en modo demo: en memoria, se pierden al reiniciar `next dev`.
 * En `globalThis` para que el hot reload no los borre.
 */
const demoGlobal = globalThis as unknown as { __pielDemoAgradecidos?: Record<string, string> };
export function demoAgradecidos() {
  return (demoGlobal.__pielDemoAgradecidos ??= {});
}

/** En demo, los donantes nuevos se cuentan desde hace 60 días: todos los de ejemplo son recientes. */
export const DEMO_CORTE_DIAS = 60;

const NOMBRES = [
  "Lucía Fernández",
  "Martín Gómez",
  "Sofía Rodríguez",
  "Juan Pérez",
  "Valentina López",
  "Tomás Díaz",
  "Camila Romero",
  "Mateo Sánchez",
];
const MEDIOS = ["account_money", "visa", "master", "debvisa", "rapipago", "naranja"];
const ESTADOS = ["aprobada", "aprobada", "aprobada", "aprobada", "pendiente", "rechazada"] as const;

export function demoData() {
  const ahora = new Date();
  const meses = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth() - 11 + i, 1));
    // Curva creciente con algo de ruido fijo, para que se parezca a datos reales.
    const ruido = [0.8, 1.1, 0.9, 1.3, 1.0, 1.2, 0.95, 1.4, 1.1, 1.25, 1.5, 1.35][i];
    return {
      mes: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
      unica: Math.round((180_000 + i * 22_000) * ruido),
      mensual: Math.round(60_000 + i * 18_000),
      cantidad: Math.round(14 + i * 1.5 * ruido),
      altasSuscripcion: [2, 1, 3, 2, 4, 2, 5, 3, 4, 6, 5, 7][i],
    };
  });

  const actual = meses[11];
  const resumen: ResumenDonaciones = {
    totalAprobadoMes: actual.unica + actual.mensual,
    cantidadAprobadaMes: actual.cantidad,
    totalAprobadoHistorico: meses.reduce((s, m) => s + m.unica + m.mensual, 0) + 1_850_000,
    cantidadPendiente: 4,
    suscripcionesActivas: 31,
    aporteMensualActivo: 262_000,
  };

  const estadisticas: EstadisticasDonaciones = {
    meses,
    porEstado: [
      { clave: "aprobada", cantidad: 214, monto: 4_120_000 },
      { clave: "pendiente", cantidad: 4, monto: 52_000 },
      { clave: "rechazada", cantidad: 17, monto: 230_000 },
      { clave: "devuelta", cantidad: 2, monto: 15_000 },
    ],
    porMedio: [
      { clave: "account_money", cantidad: 92, monto: 1_780_000 },
      { clave: "transferencia", cantidad: 6, monto: 1_120_000 },
      { clave: "visa", cantidad: 51, monto: 1_040_000 },
      { clave: "master", cantidad: 33, monto: 640_000 },
      { clave: "debvisa", cantidad: 24, monto: 410_000 },
      { clave: "rapipago", cantidad: 9, monto: 160_000 },
      { clave: "naranja", cantidad: 5, monto: 90_000 },
    ],
    suscripcionesPorEstado: [
      { clave: "activa", cantidad: 31, monto: 262_000 },
      { clave: "pausada", cantidad: 2, monto: 15_000 },
      { clave: "cancelada", cantidad: 8, monto: 61_000 },
    ],
  };

  const donaciones: Donacion[] = Array.from({ length: 12 }, (_, i) => {
    const creado = new Date(ahora.getTime() - i * 26 * 3600 * 1000).toISOString();
    const mensual = i % 3 === 1;
    return {
      id: 1000 - i,
      creado_en: creado,
      actualizado_en: creado,
      nombre: NOMBRES[i % NOMBRES.length],
      email: `donante${i + 1}@ejemplo.com`,
      monto: String([5000, 10000, 3000, 15000, 8000, 20000][i % 6]),
      moneda: "ARS",
      frecuencia: mensual ? "mensual" : "unica",
      tipo: "individual",
      estado: ESTADOS[i % ESTADOS.length],
      referencia: `demo-${i}`,
      mp_payment_id: String(90000000 + i),
      mp_status: null,
      metodo_pago: MEDIOS[i % MEDIOS.length],
      origen: "demo",
      mp_preapproval_id: null,
    };
  });

  const suscripciones: Suscripcion[] = Array.from({ length: 5 }, (_, i) => {
    const creado = new Date(ahora.getTime() - i * 9 * 24 * 3600 * 1000).toISOString();
    return {
      id: 500 - i,
      creado_en: creado,
      actualizado_en: creado,
      nombre: NOMBRES[(i + 3) % NOMBRES.length],
      email: `aporte${i + 1}@ejemplo.com`,
      monto: String([5000, 8000, 10000, 3000, 6000][i]),
      moneda: "ARS",
      estado: (["activa", "activa", "pausada", "activa", "cancelada"] as const)[i],
      referencia: `demo-s-${i}`,
      mp_preapproval_id: `demo-pre-${i}`,
      mp_status: null,
      origen: "demo",
      meses: i % 2 === 0 ? 12 : null,
      fin: null,
    };
  });

  const transferencias: Transferencia[] = Array.from({ length: 4 }, (_, i) => {
    const dia = new Date(ahora.getTime() - i * 6 * 24 * 3600 * 1000);
    return {
      id: 50 - i,
      creado_en: dia.toISOString(),
      actualizado_en: dia.toISOString(),
      fecha: dia.toISOString().slice(0, 10),
      nombre: ["Ferretería Don Luis", "Ana Martínez", "Club de Leones", "Pablo Ríos"][i],
      email: i % 2 === 0 ? "" : `transfer${i}@ejemplo.com`,
      documento: ["30-71234567-8", "27-28111222-3", "", "20-33444555-6"][i],
      monto: String([250000, 20000, 500000, 15000][i]),
      moneda: "ARS",
      frecuencia: i === 1 ? "mensual" : "unica",
      banco_origen: ["Galicia", "Mercado Pago", "Nación", "Ualá"][i],
      comprobante: `OP-${880000 + i}`,
      notas: i === 0 ? "Donación por el aniversario del local" : "",
    };
  });

  return { resumen, estadisticas, donaciones, suscripciones, transferencias };
}
