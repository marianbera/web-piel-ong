/**
 * Clases compartidas por todos los editores del panel, para que inputs, botones
 * y tarjetas se vean iguales en todas las secciones.
 */

export const inputClass =
  "mt-1.5 w-full rounded-xl border border-piel-navy/12 bg-white/80 px-3.5 py-2.5 text-sm text-piel-navy shadow-[inset_0_1px_2px_rgb(30_26_71/0.06)] outline-none backdrop-blur transition placeholder:text-piel-text/40 focus:border-piel-blue/50 focus:bg-white focus:ring-4 focus:ring-piel-blue/15";

/**
 * Desplegable de los filtros de las tablas. En mobile van de a dos por fila:
 * ocupan media fila, con letra y relleno más chicos; desde sm, el ancho de su texto.
 */
export const selectFiltroClass =
  "w-full truncate rounded-xl border border-piel-navy/12 bg-white/80 py-2.5 pl-3 pr-7 text-[0.8125rem] text-piel-navy shadow-[inset_0_1px_2px_rgb(30_26_71/0.06)] outline-none backdrop-blur transition focus:border-piel-blue/50 focus:bg-white focus:ring-4 focus:ring-piel-blue/15 sm:w-auto sm:pl-3.5 sm:pr-8 sm:text-sm";

export const labelClass = "text-sm font-medium text-piel-navy";

/** Tarjeta de vidrio: cada fila, área o bloque de un editor. */
export const cardClass = "glass rounded-3xl p-5 sm:p-6";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-b from-piel-navy/90 to-piel-navy px-6 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgb(30_26_71/0.6),inset_0_1px_0_rgb(255_255_255/0.2)] transition hover:-translate-y-px hover:shadow-[0_12px_24px_-8px_rgb(30_26_71/0.6),inset_0_1px_0_rgb(255_255_255/0.2)] disabled:translate-y-0 disabled:opacity-50";

export const secondaryButton =
  "glass inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-piel-navy transition hover:-translate-y-px hover:bg-white/90";

/** Botón chico de icono (subir, bajar). */
export const iconButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/80 bg-white/60 text-sm font-semibold text-piel-navy transition hover:bg-piel-navy hover:text-white disabled:opacity-30 disabled:hover:bg-white/60 disabled:hover:text-piel-navy";

export const dangerButton =
  "inline-flex items-center justify-center rounded-full border border-piel-burgundy/20 bg-white/50 px-3 py-1.5 text-xs font-semibold text-piel-burgundy transition hover:bg-piel-burgundy hover:text-white";

export const dangerIconButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-full border border-piel-burgundy/20 bg-white/50 text-xs font-semibold text-piel-burgundy transition hover:bg-piel-burgundy hover:text-white";
