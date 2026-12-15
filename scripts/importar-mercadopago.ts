/**
 * Importa el historial de donaciones de Mercado Pago a la base de donantes.
 *
 * Trae de la API de MP, con el mismo MP_ACCESS_TOKEN del sitio:
 * - los pagos recibidos (donaciones únicas y cobros de aportes mensuales), y
 * - las suscripciones (aportes mensuales), con su estado actual.
 *
 * Uso (desde la raíz del repo, con DATABASE_URL y MP_ACCESS_TOKEN en .env.local):
 *
 *   npm run importar:mp                      → prueba: solo muestra qué cargaría
 *   npm run importar:mp -- --aplicar         → escribe en la base
 *   npm run importar:mp -- --desde 2022-01-01
 *   npm run importar:mp -- --excluir money_transfer
 *
 * Qué se importa: solo los pagos que **cobró** la cuenta de PIEL (la búsqueda de
 * MP también devuelve los que la cuenta hizo, como compras). Se descartan por
 * defecto las cargas de saldo propias (`account_fund`), que no son donaciones.
 *
 * Nombres: la API no informa el nombre del pagador. Se toma, en este orden, el de
 * la suscripción (para los cobros mensuales) o el del titular de la tarjeta.
 * Las suscripciones no traen email: se completa con el de sus cobros.
 *
 * Ids viejos: los cobros de las suscripciones de plan (Padrinazgo, 2023) traen
 * un id de suscripción que no es el actual. Se le pregunta a MP por cada id que
 * no vino en la búsqueda y el cobro se guarda con el id actual, así queda unido
 * a su aporte mensual (y toma su nombre). Si resulta ser una suscripción que la
 * búsqueda no devolvió, se importa también.
 *
 * Límite de MP: la búsqueda de pagos solo devuelve los últimos 12 meses. Lo
 * anterior hay que sacarlo de un reporte exportado desde el panel de MP.
 *
 * Es seguro correrlo más de una vez: cada pago y cada suscripción se identifica
 * por su id de MP, así que se actualiza en vez de duplicarse.
 *
 * El resumen no muestra nombres ni emails: son datos personales de donantes.
 */
import { resolve } from "node:path";
import {
  cerrarConexion,
  importarPagoHistorico,
  guardarSuscripcionDeMP,
  type EstadoDonacion,
} from "../src/lib/donaciones/db";
import {
  datosDeSuscripcion,
  mapearEstado,
  mapearEstadoSuscripcion,
  nombreDe,
} from "../src/lib/donaciones/mercadopago";

process.loadEnvFile(resolve(process.cwd(), ".env.local"));

const API = "https://api.mercadopago.com";
const TOKEN = process.env.MP_ACCESS_TOKEN;

const args = process.argv.slice(2);
const aplicar = args.includes("--aplicar");
const valor = (flag: string) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const desde = new Date(`${valor("--desde") ?? "2018-01-01"}T00:00:00-03:00`);
/** Tipos de operación que no son donaciones. account_fund = carga de saldo de la propia cuenta. */
const excluidos = new Set(["account_fund", ...(valor("--excluir") ?? "").split(",").filter(Boolean)]);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = Record<string, any>;

async function mp(path: string): Promise<Json> {
  for (let intento = 1; ; intento += 1) {
    const response = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
    if (response.ok) return response.json();
    // 429 o 5xx: MP pide bajar el ritmo o tuvo un problema; se reintenta un par de veces.
    if ((response.status === 429 || response.status >= 500) && intento < 4) {
      await new Promise((r) => setTimeout(r, 1500 * intento));
      continue;
    }
    throw new Error(`Mercado Pago respondió ${response.status} en ${path.split("?")[0]}: ${await response.text()}`);
  }
}

/** Todos los pagos recibidos desde `desde`, mes por mes (la búsqueda de MP pagina hasta un límite). */
async function traerPagos(): Promise<Json[]> {
  const pagos: Json[] = [];
  const ahora = new Date();
  for (let inicio = new Date(desde); inicio < ahora; ) {
    const fin = new Date(inicio);
    fin.setMonth(fin.getMonth() + 1);
    for (let offset = 0; ; offset += 100) {
      const query = new URLSearchParams({
        sort: "date_created",
        criteria: "asc",
        range: "date_created",
        begin_date: inicio.toISOString(),
        end_date: new Date(Math.min(fin.getTime(), ahora.getTime()) - 1).toISOString(),
        limit: "100",
        offset: String(offset),
      });
      const pagina = await mp(`/v1/payments/search?${query}`);
      const resultados: Json[] = pagina.results ?? [];
      pagos.push(...resultados);
      if (resultados.length < 100) break;
    }
    process.stdout.write(`\r  pagos: ${pagos.length} (hasta ${inicio.toISOString().slice(0, 7)})   `);
    inicio = fin;
  }
  process.stdout.write("\n");
  return pagos;
}

async function traerSuscripciones(): Promise<Json[]> {
  const suscripciones: Json[] = [];
  for (let offset = 0; ; offset += 100) {
    const pagina = await mp(`/preapproval/search?limit=100&offset=${offset}`);
    const resultados: Json[] = pagina.results ?? [];
    suscripciones.push(...resultados);
    if (resultados.length < 100) break;
  }
  return suscripciones;
}

/**
 * Resuelve los ids de suscripción de los cobros que no vinieron en la búsqueda.
 *
 * Los cobros de las suscripciones de plan (Padrinazgo, 2023) traen un id viejo:
 * MP lo acepta en `/preapproval/{id}` pero devuelve la suscripción con su id
 * actual, que suele ser una de las de la búsqueda. Devuelve la equivalencia
 * id del cobro → id actual, y las suscripciones que de verdad no estaban.
 */
async function resolverSuscripciones(pagos: Json[], conocidas: Json[]) {
  const ids = new Set(conocidas.map((s) => String(s.id)));
  const desconocidos = [
    ...new Set(
      pagos
        .map((p) => p.point_of_interaction?.transaction_data?.subscription_id)
        .filter((id) => Boolean(id) && !ids.has(String(id)))
        .map(String)
    ),
  ];
  const equivalencias = new Map<string, string>();
  const nuevas: Json[] = [];
  for (const id of desconocidos) {
    try {
      const suscripcion = await mp(`/preapproval/${encodeURIComponent(id)}`);
      const actual = String(suscripcion.id ?? id);
      equivalencias.set(id, actual);
      if (!ids.has(actual)) {
        ids.add(actual);
        nuevas.push(suscripcion);
      }
    } catch (error) {
      console.warn(`  No se pudo traer una suscripción: ${error instanceof Error ? error.message : error}`);
    }
  }
  return { equivalencias, nuevas, desconocidos: desconocidos.length };
}

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const contar = <T,>(items: T[], clave: (item: T) => string) =>
  items.reduce<Record<string, number>>((acc, item) => {
    const k = clave(item);
    acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});

async function main() {
  if (!TOKEN) throw new Error("Falta MP_ACCESS_TOKEN en .env.local.");
  if (aplicar && !process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL en .env.local.");

  console.log(`\nImportación desde Mercado Pago (${aplicar ? "ESCRIBE EN LA BASE" : "prueba, no escribe nada"})`);
  console.log(`Desde: ${desde.toISOString().slice(0, 10)}\n`);

  const cuenta = await mp("/users/me");
  const todosLosPagos = await traerPagos();
  const encontradas = await traerSuscripciones();

  // Solo lo que cobró la cuenta de PIEL, en pesos, sin los tipos excluidos.
  const cobrados = todosLosPagos.filter((p) => String(p.collector_id) === String(cuenta.id));
  const pagos = cobrados.filter(
    (p) => (p.currency_id ?? "ARS") === "ARS" && !excluidos.has(p.operation_type)
  );

  const { equivalencias, nuevas, desconocidos } = await resolverSuscripciones(pagos, encontradas);
  const suscripciones = [...encontradas, ...nuevas];

  const nombrePorSuscripcion = new Map(
    suscripciones.map((s) => [String(s.id), nombreDe(s.payer_first_name, s.payer_last_name)])
  );

  const filas = pagos.map((p) => {
    const idDelCobro = p.point_of_interaction?.transaction_data?.subscription_id;
    const preapprovalId: string | null = idDelCobro
      ? (equivalencias.get(String(idDelCobro)) ?? String(idDelCobro))
      : null;
    const mensual = Boolean(preapprovalId) || p.operation_type === "recurring_payment";
    const estado: EstadoDonacion = mapearEstado(p.status ?? "unknown");
    return {
      paymentId: String(p.id),
      referencia: p.external_reference || null,
      creadoEn: p.date_created,
      nombre:
        [
          nombreDe(p.payer?.first_name, p.payer?.last_name),
          preapprovalId ? (nombrePorSuscripcion.get(preapprovalId) ?? "Sin nombre") : "Sin nombre",
          nombreDe(p.card?.cardholder?.name),
        ].find((n) => n !== "Sin nombre") ?? "Sin nombre",
      email: p.payer?.email ?? "",
      monto: Number(p.transaction_amount ?? 0),
      moneda: p.currency_id ?? "ARS",
      frecuencia: mensual ? ("mensual" as const) : ("unica" as const),
      estado,
      mpStatus: p.status ?? "unknown",
      metodoPago: p.payment_method_id ?? null,
      preapprovalId,
      operationType: String(p.operation_type ?? "desconocido"),
    };
  });

  const aprobadas = filas.filter((f) => f.estado === "aprobada");
  const fechas = filas.map((f) => f.creadoEn).sort();

  console.log("── Pagos");
  console.log(`  Encontrados en MP:        ${todosLosPagos.length}`);
  console.log(`  Hechos por PIEL (no son cobros, se descartan): ${todosLosPagos.length - cobrados.length}`);
  console.log(`  Tipos excluidos (${[...excluidos].join(", ")}): ${cobrados.length - pagos.length}`);
  console.log(`  A importar:               ${filas.length}`);
  console.log(`  Período:                  ${fechas[0]?.slice(0, 10) ?? "—"} a ${fechas.at(-1)?.slice(0, 10) ?? "—"}`);
  console.log(`  Aprobados:                ${aprobadas.length}, por ${pesos.format(aprobadas.reduce((s, f) => s + f.monto, 0))}`);
  console.log(`  Únicos / cobros mensuales: ${filas.filter((f) => f.frecuencia === "unica").length} / ${filas.filter((f) => f.frecuencia === "mensual").length}`);
  console.log(`  Sin nombre del donante:   ${filas.filter((f) => f.nombre === "Sin nombre").length}`);
  console.log(`  Sin email:                ${filas.filter((f) => !f.email).length}`);
  console.log("  Por estado:", contar(filas, (f) => f.estado));
  console.log("  A importar, por tipo de operación (usá --excluir para sacar los que no sean donaciones):");
  for (const [tipo, cantidad] of Object.entries(contar(filas, (f) => f.operationType))) {
    const monto = filas.filter((f) => f.operationType === tipo).reduce((s, f) => s + f.monto, 0);
    console.log(`    ${tipo}: ${cantidad} pagos, ${pesos.format(monto)}`);
  }

  const emailPorSuscripcion = new Map<string, string>();
  for (const f of filas) if (f.preapprovalId && f.email) emailPorSuscripcion.set(f.preapprovalId, f.email);

  console.log("\n── Aportes mensuales (suscripciones)");
  console.log(`  En la búsqueda de MP:     ${encontradas.length}`);
  console.log(`  Ids viejos en los cobros: ${desconocidos} (se guardan con el id actual)`);
  console.log(`  Que no estaban en la búsqueda: ${nuevas.length}`);
  console.log(`  Cobros mensuales sin id de suscripción: ${filas.filter((f) => f.frecuencia === "mensual" && !f.preapprovalId).length}`);
  console.log("  Por estado:", contar(suscripciones, (s) => mapearEstadoSuscripcion(s.status ?? "unknown")));
  console.log(`  Sin nombre / sin email:   ${suscripciones.filter((s) => nombreDe(s.payer_first_name, s.payer_last_name) === "Sin nombre").length} / ${suscripciones.filter((s) => !s.payer_email && !emailPorSuscripcion.has(String(s.id))).length}`);

  if (!aplicar) {
    console.log("\nNo se escribió nada. Si los números cierran, corré de nuevo con --aplicar.\n");
    return;
  }

  console.log("\nEscribiendo…");
  let hechos = 0;
  for (const s of suscripciones) {
    await guardarSuscripcionDeMP({
      ...datosDeSuscripcion(s, String(s.id), emailPorSuscripcion.get(String(s.id)) ?? ""),
      origen: "importado-mp",
    });
    process.stdout.write(`\r  suscripciones: ${++hechos}/${suscripciones.length}   `);
  }
  process.stdout.write("\n");

  hechos = 0;
  for (const fila of filas) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { operationType, ...pago } = fila;
    await importarPagoHistorico(pago);
    process.stdout.write(`\r  pagos: ${++hechos}/${filas.length}   `);
  }
  process.stdout.write("\n\nListo. Ya se ve en /panel/donaciones.\n\n");
}

main()
  .catch((error) => {
    console.error(`\nError: ${error instanceof Error ? error.message : error}\n`);
    process.exitCode = 1;
  })
  .finally(() => cerrarConexion());
