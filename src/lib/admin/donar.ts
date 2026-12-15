import type { AdminDatosBancarios, AdminDonarConfig } from "@/lib/admin/types";
import {
  datosBancarios,
  donarContent,
  MONTO_UNICO_MAXIMO,
  MONTO_UNICO_MINIMO,
} from "@/lib/content/donar";
import type { AmountOption } from "@/types/donation";

/**
 * Montos y datos bancarios de la página Donar, editables desde `/panel/donar`.
 * Solo funciones puras: las usan el panel (cliente), la ruta de guardado y el
 * checkout, que valida contra los mismos montos que muestra la página.
 */

/** Semilla: lo que vive en `lib/content/donar.ts`, hasta que alguien guarde desde el panel. */
export const seedDonar: AdminDonarConfig = {
  montosMensuales: donarContent.amountOptions.map((option) => option.value),
  montosUnicos: donarContent.amountOptions.map((option) => option.value),
  montoUnicoMinimo: MONTO_UNICO_MINIMO,
  montoUnicoMaximo: MONTO_UNICO_MAXIMO,
  banco: { ...datosBancarios },
};

export const CAMPOS_BANCARIOS: { key: keyof AdminDatosBancarios; label: string; placeholder: string }[] = [
  { key: "titular", label: "Titular", placeholder: "Nombre del titular de la cuenta" },
  { key: "banco", label: "Banco", placeholder: "Santander, Galicia…" },
  { key: "cuenta", label: "Cuenta", placeholder: "Cuenta Corriente en Pesos 000-000000/0" },
  { key: "cbu", label: "CBU", placeholder: "22 dígitos" },
  { key: "alias", label: "Alias", placeholder: "ALIAS.DE.LA.CUENTA" },
  { key: "cuit", label: "CUIT", placeholder: "30-00000000-0" },
];

/** Tope de montos por lista: más no entran bien en el formulario. */
export const MAX_MONTOS = 8;

const miles = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** "$5.000": como se muestra cada monto en el formulario de Donar. */
export const etiquetaMonto = (valor: number) => `$${miles.format(valor)}`;

export const opcionesDeMontos = (montos: number[]): AmountOption[] =>
  montos.map((value) => ({ value, label: etiquetaMonto(value) }));

/**
 * Completa lo guardado con la semilla, por si el JSON es de una versión anterior
 * o quedó a medio escribir: la página Donar nunca se queda sin montos.
 */
export function completarDonar(guardado: Partial<AdminDonarConfig> | null | undefined): AdminDonarConfig {
  const montos = (lista: unknown, semilla: number[]) =>
    Array.isArray(lista) && lista.length > 0 && lista.every((n) => Number.isInteger(n) && n > 0)
      ? (lista as number[])
      : semilla;
  const numero = (valor: unknown, semilla: number) =>
    Number.isInteger(valor) && (valor as number) > 0 ? (valor as number) : semilla;

  const banco = { ...seedDonar.banco };
  for (const { key } of CAMPOS_BANCARIOS) {
    const valor = guardado?.banco?.[key];
    if (typeof valor === "string") banco[key] = valor;
  }

  return {
    montosMensuales: montos(guardado?.montosMensuales, seedDonar.montosMensuales),
    montosUnicos: montos(guardado?.montosUnicos, seedDonar.montosUnicos),
    montoUnicoMinimo: numero(guardado?.montoUnicoMinimo, seedDonar.montoUnicoMinimo),
    montoUnicoMaximo: numero(guardado?.montoUnicoMaximo, seedDonar.montoUnicoMaximo),
    banco,
  };
}

/**
 * Valida y limpia lo que manda el panel. Devuelve el texto del problema o la
 * configuración lista para guardar (montos ordenados de menor a mayor, sin
 * repetidos, y textos sin espacios de más).
 */
export function validarDonar(raw: unknown): { error: string } | { config: AdminDonarConfig } {
  const datos = (raw ?? {}) as Record<string, unknown>;

  const lista = (valor: unknown, nombre: string): number[] | string => {
    if (!Array.isArray(valor) || valor.length === 0) return `Cargá al menos un monto ${nombre}.`;
    if (valor.some((n) => !Number.isInteger(n) || (n as number) <= 0))
      return `Los montos ${nombre} tienen que ser números enteros mayores a cero.`;
    const unicos = [...new Set(valor as number[])].sort((a, b) => a - b);
    if (unicos.length > MAX_MONTOS) return `Puede haber hasta ${MAX_MONTOS} montos ${nombre}.`;
    return unicos;
  };

  const montosMensuales = lista(datos.montosMensuales, "del aporte mensual");
  if (typeof montosMensuales === "string") return { error: montosMensuales };
  const montosUnicos = lista(datos.montosUnicos, "de la donación por única vez");
  if (typeof montosUnicos === "string") return { error: montosUnicos };

  const minimo = datos.montoUnicoMinimo;
  const maximo = datos.montoUnicoMaximo;
  if (!Number.isInteger(minimo) || (minimo as number) <= 0)
    return { error: "El monto mínimo de la donación por única vez tiene que ser un número entero mayor a cero." };
  if (!Number.isInteger(maximo) || (maximo as number) < (minimo as number))
    return { error: "El monto máximo de la donación por única vez tiene que ser mayor o igual al mínimo." };

  const bancoRaw = (datos.banco ?? {}) as Record<string, unknown>;
  const banco = {} as AdminDatosBancarios;
  for (const { key } of CAMPOS_BANCARIOS) {
    const valor = bancoRaw[key];
    banco[key] = typeof valor === "string" ? valor.trim().replace(/\s+/g, " ") : "";
  }
  // El CBU y el alias son lo que la gente copia: un error de tipeo manda la plata a otro lado.
  banco.cbu = banco.cbu.replace(/[\s-]/g, "");
  if (banco.cbu && !/^\d{22}$/.test(banco.cbu)) return { error: "El CBU tiene que tener 22 números." };
  if (banco.alias && !/^[A-Za-z0-9.-]{6,20}$/.test(banco.alias))
    return { error: "El alias tiene que tener entre 6 y 20 caracteres: letras, números, puntos o guiones." };

  return {
    config: {
      montosMensuales,
      montosUnicos,
      montoUnicoMinimo: minimo as number,
      montoUnicoMaximo: maximo as number,
      banco,
    },
  };
}
