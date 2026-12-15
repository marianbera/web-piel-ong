import type { DonarPageContent } from "@/types/donation";

/**
 * Modelo de donación (dic. 2026):
 *
 * - Aporte MENSUAL: montos FIJOS —la persona elige uno, no escribe el suyo— y
 *   una duración (por ejemplo, $3.000 por mes durante 6 meses). Mercado Pago
 *   cobra solo cada mes hasta la fecha de fin.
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
// TEMPORAL (dic. 2026): bajado a $1 para la prueba de punta a punta con un pago real.
// Volver a 1000 después de la prueba.
export const MONTO_UNICO_MINIMO = 1;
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
    { value: 3000, label: "$3.000" },
    { value: 6000, label: "$6.000" },
    { value: 12000, label: "$12.000" },
  ],
  // PIEL dio el ejemplo de 6 meses. TODO: confirmar con PIEL qué duraciones ofrecer.
  durationOptions: [
    { months: 6, label: "6 meses" },
    { months: 12, label: "12 meses" },
    { months: null, label: "Sin fecha de fin" },
  ],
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

/**
 * TODO(PIEL): falta definir a qué correo se escribe para dar de baja el aporte
 * mensual. Cuando esté, reemplazar acá y el aviso aparece bajo los montos.
 */
export const bajaAporteMensualEmail = "";
