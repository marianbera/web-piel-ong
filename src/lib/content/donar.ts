import type { DonarPageContent } from "@/types/donation";

/**
 * IMPORTANTE: los montos, el rango del monto libre y los datos bancarios se
 * editan desde el panel (Edición del sitio web → Donaciones, `/panel/donar`).
 * Lo de este archivo es solo la semilla: se usa mientras nadie haya guardado
 * desde el panel. Después manda lo guardado (ver `lib/admin/donar.ts`).
 *
 * Modelo de donación (dic. 2026):
 *
 * - Aporte MENSUAL: montos FIJOS —la persona elige uno, no escribe el suyo—,
 *   siempre sin fecha de fin. Mercado Pago cobra solo cada mes hasta que la
 *   persona lo da de baja.
 * - Donación POR ÚNICA VEZ: los mismos montos sugeridos, o el que la persona
 *   quiera escribir, entre `MONTO_UNICO_MINIMO` y `MONTO_UNICO_MAXIMO`.
 *
 * El servidor (`api/donations/checkout`) valida lo mismo: en el mensual solo
 * acepta los montos y duraciones de esta lista, y en el único, un entero dentro
 * del rango. No alcanza con tocar el formulario para cobrar otra cosa.
 *
 * Con `false` se oculta el selector "Por única vez / Todos los meses" y todo
 * vuelve a ser mensual.
 */
export const DONACION_UNICA_HABILITADA = true;

/** Límites del monto libre de la donación por única vez, en pesos. */
export const MONTO_UNICO_MINIMO = 1000;
// TODO(PIEL): confirmar el tope. Evita errores de tipeo (un cero de más) y montos
// que Mercado Pago rechazaría igual; para donaciones mayores, la transferencia.
export const MONTO_UNICO_MAXIMO = 5_000_000;

export const donarContent: DonarPageContent = {
  header: {
    title: "Donar",
    subtitle: "Podés ayudar a devolver una sonrisa.",
  },
  intro:
    "Cada colaboración ayuda a que **más niños accedan al tratamiento que necesitan**. Podés sumarte con un aporte mensual o hacer una donación por única vez, con el monto que elijas.",
  // El texto largo de la fuente 1.4 se movió al pie de la página: PIEL pidió que
  // los montos se vean de entrada, sin scrollear.
  paragraphs: [
    "Detrás de cada consulta, tratamiento, cirugía y sonrisa recuperada existe una red de personas comprometidas con una misma convicción: que **todos los niños merecen la oportunidad de acceder al tratamiento que necesitan**.",
    "Gracias a ese compromiso colectivo, **miles de niños pudieron acceder a tratamientos especializados** y miles de familias encontraron contención, orientación y esperanza. Hoy podés formar parte de esa historia.",
  ],
  // Foto elegida por PIEL para Donar. Va junto al texto del pie, no arriba: así los
  // montos se siguen viendo sin scrollear.
  image: {
    src: "/se-parte/donar.jpg",
    alt: "Un nene sonriendo con un globo en la sala de espera de Asociación PIEL",
    position: "object-[center_30%]",
  },
  // Montos fijos mensuales que definió PIEL. En el mensual no hay "otro monto";
  // en la donación por única vez son sugerencias y se puede escribir otro.
  amountOptions: [
    { value: 5000, label: "$5.000" },
    { value: 10000, label: "$10.000" },
    { value: 15000, label: "$15.000" },
  ],
  // PIEL pidió que todos los aportes mensuales sean sin fecha de fin. Con una
  // sola opción, el formulario no muestra el selector de duración.
  durationOptions: [{ months: null, label: "Sin fecha de fin" }],
};

/**
 * Datos para donar por transferencia bancaria (los pasó PIEL en dic. 2026).
 * Un campo vacío no se muestra; si quedan todos vacíos, el bloque no aparece.
 */
export const datosBancarios = {
  titular: "PIEL ASOC CIV SIN F DE LUCRO",
  banco: "Santander",
  cuenta: "Cuenta Corriente en Pesos 519-000665/7",
  cbu: "0720519420000000066572",
  alias: "ASOCIACION.PIEL",
  cuit: "30-63405503-3",
};

