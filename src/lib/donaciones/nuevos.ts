import type { Donacion, Transferencia } from "@/lib/donaciones/db";
import { diaLocal } from "@/lib/donaciones/formato";

/**
 * Donantes nuevos: quién aportó por primera vez, para que el equipo le escriba
 * y le agradezca.
 *
 * No se guarda en cada donación: se calcula con lo que el panel ya lee. Un
 * donante es nuevo si su primer aporte aprobado (pago de Mercado Pago, cobro
 * de un aporte mensual o transferencia cargada a mano) cae desde `CORTE` y
 * hace menos de `DIAS_NUEVO` días. Lo único que se guarda en la base es a
 * quién ya se le agradeció (tabla `donantes_agradecidos`).
 *
 * Solo pura lógica: la usan la página (servidor) y las tablas (navegador).
 */

/**
 * Desde cuándo se cuentan donantes nuevos: el día en que se publicó esta
 * función. El historial de Mercado Pago arranca en dic. 2025, así que antes
 * de esta fecha alguien que dona desde hace años podría parecer nuevo.
 */
export const CORTE_NUEVOS = "2026-12-15";

/** Cuántos días se ve el tag "Nuevo" desde el primer aporte, se le haya agradecido o no. */
export const DIAS_NUEVO = 60;

export type MedioPrimerAporte = "unica" | "mensual" | "transferencia";

export interface NuevoDonante {
  /** Identifica a la persona: "email:…", "doc:…" o "nombre:…". Es lo que se guarda al agradecer. */
  clave: string;
  nombre: string;
  /** Vacío si no dejó email: no se le puede escribir. */
  email: string;
  documento: string;
  /** Instante del primer aporte (ISO). */
  primerAporte: string;
  /** Día del primer aporte en Argentina, "AAAA-MM-DD". */
  dia: string;
  monto: number;
  medio: MedioPrimerAporte;
  /** `payment_method_id` de Mercado Pago; null en las transferencias. */
  metodoPago: string | null;
  /** La fila del primer aporte: "d:<id>" (donaciones) o "t:<id>" (transferencias). */
  fila: string;
  /** Si el primer aporte fue el cobro de un aporte mensual, la suscripción. */
  preapprovalId: string | null;
  /** Aportes aprobados desde el primero, incluido. */
  aportes: number;
  total: number;
  /** Último día en que se ve el tag, "AAAA-MM-DD". */
  hasta: string;
  /** Cuándo se marcó como agradecido (ISO), o null. */
  agradecidoEn: string | null;
}

const sinAcentos = (texto: string) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * A quién pertenece un aporte. El email es lo más confiable; si no hay (pasa
 * en transferencias cargadas a mano), el DNI/CUIT; y si tampoco, el nombre.
 * "Sin nombre" sin email no identifica a nadie: devuelve null.
 */
export function claveDonante(email: string, documento = "", nombre = ""): string | null {
  const mail = email.trim().toLowerCase();
  if (mail) return `email:${mail}`;
  const doc = documento.replace(/\D/g, "");
  if (doc.length >= 7) return `doc:${doc}`;
  const persona = sinAcentos(nombre).toLowerCase().replace(/\s+/g, " ").trim();
  if (persona && persona !== "sin nombre") return `nombre:${persona}`;
  return null;
}

/** "2026-12-15" + 60 → "2027-02-13". */
export function sumarDias(dia: string, dias: number) {
  const [y, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10);
}

interface Aporte {
  clave: string;
  instante: string;
  dia: string;
  nombre: string;
  email: string;
  documento: string;
  monto: number;
  medio: MedioPrimerAporte;
  metodoPago: string | null;
  fila: string;
  preapprovalId: string | null;
}

export function calcularNuevosDonantes({
  donaciones,
  transferencias,
  agradecidos,
  hoy = diaLocal(new Date()),
  corte = CORTE_NUEVOS,
}: {
  donaciones: Donacion[];
  transferencias: Transferencia[];
  /** Clave del donante → cuándo se le agradeció. */
  agradecidos: Record<string, string>;
  /** "AAAA-MM-DD" en Argentina. */
  hoy?: string;
  corte?: string;
}): NuevoDonante[] {
  const aportes: Aporte[] = [];

  for (const d of donaciones) {
    if (d.estado !== "aprobada") continue;
    const clave = claveDonante(d.email, "", d.nombre);
    if (!clave) continue;
    aportes.push({
      clave,
      instante: new Date(d.creado_en).toISOString(),
      dia: diaLocal(d.creado_en),
      nombre: d.nombre,
      email: d.email.trim(),
      documento: "",
      monto: Number(d.monto),
      medio: d.frecuencia === "mensual" ? "mensual" : "unica",
      metodoPago: d.metodo_pago,
      fila: `d:${d.id}`,
      preapprovalId: d.mp_preapproval_id,
    });
  }

  for (const t of transferencias) {
    const clave = claveDonante(t.email, t.documento, t.nombre);
    if (!clave) continue;
    aportes.push({
      clave,
      // Mediodía: la transferencia tiene día, no hora.
      instante: `${t.fecha}T15:00:00.000Z`,
      dia: t.fecha,
      nombre: t.nombre,
      email: t.email.trim(),
      documento: t.documento,
      monto: Number(t.monto),
      medio: "transferencia",
      metodoPago: null,
      fila: `t:${t.id}`,
      preapprovalId: null,
    });
  }

  const porDonante = new Map<string, Aporte[]>();
  for (const aporte of aportes) {
    const lista = porDonante.get(aporte.clave);
    if (lista) lista.push(aporte);
    else porDonante.set(aporte.clave, [aporte]);
  }

  const nuevos: NuevoDonante[] = [];
  for (const [clave, lista] of porDonante) {
    lista.sort((a, b) => a.instante.localeCompare(b.instante));
    const primero = lista[0];
    const hasta = sumarDias(primero.dia, DIAS_NUEVO - 1);
    if (primero.dia < corte || hoy > hasta) continue;

    // El nombre más reciente que no sea "Sin nombre"; lo mismo con email y documento.
    const ultimo = (campo: (a: Aporte) => string) =>
      [...lista].reverse().map(campo).find((v) => v && v !== "Sin nombre") ?? "";

    nuevos.push({
      clave,
      nombre: ultimo((a) => a.nombre) || "Sin nombre",
      email: ultimo((a) => a.email),
      documento: ultimo((a) => a.documento),
      primerAporte: primero.instante,
      dia: primero.dia,
      monto: primero.monto,
      medio: primero.medio,
      metodoPago: primero.metodoPago,
      fila: primero.fila,
      preapprovalId: primero.preapprovalId,
      aportes: lista.length,
      total: lista.reduce((suma, a) => suma + a.monto, 0),
      hasta,
      agradecidoEn: agradecidos[clave] ?? null,
    });
  }

  return nuevos.sort((a, b) => b.primerAporte.localeCompare(a.primerAporte));
}

/** Cómo se ve el tag en una fila de las tablas: `true` si ya se le agradeció. */
export type MarcasNuevos = Record<string, boolean>;

/**
 * Las filas que llevan el tag en las tablas de donaciones, aportes mensuales y
 * transferencias: la del primer aporte ("d:12", "t:3") y, si fue un cobro
 * mensual, su suscripción ("s:<preapproval>").
 */
export function marcasDeNuevos(nuevos: NuevoDonante[]): MarcasNuevos {
  const marcas: MarcasNuevos = {};
  for (const n of nuevos) {
    marcas[n.fila] = n.agradecidoEn !== null;
    if (n.preapprovalId) marcas[`s:${n.preapprovalId}`] = n.agradecidoEn !== null;
  }
  return marcas;
}
