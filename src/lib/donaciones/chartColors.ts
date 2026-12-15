/**
 * Colores de los gráficos del tablero de donaciones.
 *
 * Viven en un módulo común (no en `charts.tsx`, que es "use client") porque los
 * usa también la página, que es un componente de servidor: una constante
 * importada desde un módulo de cliente llega al servidor como referencia, no
 * como valor.
 *
 * Paleta de series validada para daltonismo (azul de marca + rosa bordó): la
 * donación única es siempre azul y el aporte mensual siempre rosa.
 */
export const SERIES = {
  unica: "#2b74b6",
  mensual: "#c2477a",
} as const;

/** Colores de estado: reservados para estados, siempre acompañados de su nombre. */
export const STATUS = {
  good: "#1f9d61",
  warning: "#e0a106",
  critical: "#d64545",
  neutral: "#94a3b8",
} as const;
