import { Pool } from "pg";
import { MEDIO_TRANSFERENCIA, type DatosTransferencia } from "@/lib/donaciones/transferencias";

/**
 * Registro de donaciones, en Azure Database for PostgreSQL.
 *
 * ¿Por qué una base y no un JSON en Blob como el resto del contenido del panel?
 * Porque acá se guarda plata. Si dos webhooks de Mercado Pago llegan al mismo
 * tiempo, un ciclo "leer JSON → agregar → escribir JSON" pierde uno de los dos
 * registros. Un INSERT es atómico y no tiene ese problema.
 *
 * La conexión sale de `DATABASE_URL`, cargada en las variables del App Service
 * (ver HANDOFF.md). Cualquier Postgres sirve: el driver es `pg`, el estándar.
 *
 * Dos tablas:
 * - `donaciones`: cada movimiento de plata. Un aporte único es una fila; un
 *   aporte mensual suma una fila por cada cobro del mes.
 * - `suscripciones`: quién tiene un aporte mensual y en qué estado está. No
 *   suma plata por sí misma: la plata son sus cobros, en `donaciones`.
 * - `transferencias`: las transferencias bancarias que el equipo carga a mano
 *   desde el panel. Ya llegaron a la cuenta, así que cuentan como aprobadas.
 */

export type EstadoDonacion = "pendiente" | "aprobada" | "rechazada" | "devuelta";
export type FrecuenciaDonacion = "unica" | "mensual";
export type EstadoSuscripcion = "pendiente" | "activa" | "pausada" | "cancelada";

export interface Donacion {
  id: number;
  creado_en: string;
  actualizado_en: string;
  nombre: string;
  email: string;
  monto: string;
  moneda: string;
  frecuencia: FrecuenciaDonacion;
  tipo: string;
  estado: EstadoDonacion;
  referencia: string;
  mp_payment_id: string | null;
  mp_status: string | null;
  metodo_pago: string | null;
  origen: string | null;
  /** Solo en los cobros de un aporte mensual: la suscripción que los generó. */
  mp_preapproval_id: string | null;
}

export interface Transferencia {
  id: number;
  creado_en: string;
  actualizado_en: string;
  /** Día en que se acreditó, "AAAA-MM-DD". */
  fecha: string;
  nombre: string;
  email: string;
  documento: string;
  monto: string;
  moneda: string;
  frecuencia: FrecuenciaDonacion;
  banco_origen: string;
  comprobante: string;
  notas: string;
}

export interface Suscripcion {
  id: number;
  creado_en: string;
  actualizado_en: string;
  nombre: string;
  email: string;
  monto: string;
  moneda: string;
  estado: EstadoSuscripcion;
  referencia: string;
  mp_preapproval_id: string | null;
  mp_status: string | null;
  origen: string | null;
  /** Duración elegida en meses. `null` = sin fecha de fin (o suscripción hecha fuera del sitio). */
  meses: number | null;
  /** Fecha de fin enviada a Mercado Pago, si el aporte tiene duración. */
  fin: string | null;
}

function connectionString() {
  return process.env.DATABASE_URL;
}

export function isDonationsDbConfigured() {
  return Boolean(connectionString());
}

/** Fila genérica: las consultas tipan su resultado donde lo usan. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fila = Record<string, any>;
type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Fila[]>;

/**
 * Un solo pool por proceso. En desarrollo, el hot reload re-evalúa el módulo:
 * guardarlo en `globalThis` evita abrir un pool nuevo en cada cambio.
 */
const globalPool = globalThis as unknown as { __pielDonacionesPool?: Pool };

function pool() {
  const url = connectionString();
  if (!url) {
    throw new Error(
      "Falta la base de datos de donaciones: cargar DATABASE_URL en las variables del App Service."
    );
  }
  if (!globalPool.__pielDonacionesPool) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    globalPool.__pielDonacionesPool = new Pool({
      connectionString: url,
      // Azure exige TLS. Un Postgres local de desarrollo, no.
      ssl: local ? undefined : { rejectUnauthorized: true },
      max: 5,
      idleTimeoutMillis: 30_000,
      // Sin estos topes, si la base no responde (por ejemplo, el firewall de Azure no
      // deja pasar al App Service), cada página del panel queda colgada hasta que el
      // sistema operativo corta la conexión. Mejor fallar rápido y mostrar el aviso.
      connectionTimeoutMillis: 5_000,
      query_timeout: 15_000,
    });
  }
  return globalPool.__pielDonacionesPool;
}

/**
 * Consultas con template string, como el driver de Neon que se usaba antes:
 * cada `${valor}` viaja como parámetro ($1, $2…), nunca pegado al SQL, así que
 * no hay inyección posible.
 */
function client(): Sql {
  const db = pool();
  return async (strings, ...values) => {
    const text = strings.reduce(
      (acc, part, i) => acc + part + (i < values.length ? `$${i + 1}` : ""),
      ""
    );
    const result = await db.query(text, values);
    return result.rows;
  };
}

/**
 * Crea la tabla si no existe. Se ejecuta una sola vez por proceso del servidor:
 * así no hace falta un paso de migración manual al desplegar.
 */
let schemaReady: Promise<void> | null = null;

function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = client();
      await sql`
        CREATE TABLE IF NOT EXISTS donaciones (
          id             BIGSERIAL PRIMARY KEY,
          creado_en      TIMESTAMPTZ  NOT NULL DEFAULT now(),
          actualizado_en TIMESTAMPTZ  NOT NULL DEFAULT now(),
          nombre         TEXT         NOT NULL,
          email          TEXT         NOT NULL,
          monto          NUMERIC(12,2) NOT NULL,
          moneda         TEXT         NOT NULL DEFAULT 'ARS',
          frecuencia     TEXT         NOT NULL DEFAULT 'unica',
          tipo           TEXT         NOT NULL DEFAULT 'individual',
          estado         TEXT         NOT NULL DEFAULT 'pendiente',
          referencia     TEXT         NOT NULL UNIQUE,
          mp_payment_id  TEXT UNIQUE,
          mp_status      TEXT,
          metodo_pago    TEXT,
          origen         TEXT
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS donaciones_creado_en_idx ON donaciones (creado_en DESC)`;
      await sql`CREATE INDEX IF NOT EXISTS donaciones_estado_idx ON donaciones (estado)`;
      // Agregada con el aporte mensual: el ALTER cubre las bases creadas antes.
      await sql`ALTER TABLE donaciones ADD COLUMN IF NOT EXISTS mp_preapproval_id TEXT`;

      await sql`
        CREATE TABLE IF NOT EXISTS suscripciones (
          id                BIGSERIAL PRIMARY KEY,
          creado_en         TIMESTAMPTZ   NOT NULL DEFAULT now(),
          actualizado_en    TIMESTAMPTZ   NOT NULL DEFAULT now(),
          nombre            TEXT          NOT NULL,
          email             TEXT          NOT NULL,
          monto             NUMERIC(12,2) NOT NULL,
          moneda            TEXT          NOT NULL DEFAULT 'ARS',
          estado            TEXT          NOT NULL DEFAULT 'pendiente',
          referencia        TEXT          NOT NULL UNIQUE,
          mp_preapproval_id TEXT UNIQUE,
          mp_status         TEXT,
          origen            TEXT
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS suscripciones_estado_idx ON suscripciones (estado)`;
      // Agregadas con los aportes de duración fija (nov. 2026): cubren bases ya creadas.
      await sql`ALTER TABLE suscripciones ADD COLUMN IF NOT EXISTS meses INTEGER`;
      await sql`ALTER TABLE suscripciones ADD COLUMN IF NOT EXISTS fin TIMESTAMPTZ`;

      // Agregada en dic. 2026: transferencias cargadas a mano desde el panel.
      await sql`
        CREATE TABLE IF NOT EXISTS transferencias (
          id             BIGSERIAL PRIMARY KEY,
          creado_en      TIMESTAMPTZ   NOT NULL DEFAULT now(),
          actualizado_en TIMESTAMPTZ   NOT NULL DEFAULT now(),
          fecha          DATE          NOT NULL,
          nombre         TEXT          NOT NULL,
          email          TEXT          NOT NULL DEFAULT '',
          documento      TEXT          NOT NULL DEFAULT '',
          monto          NUMERIC(12,2) NOT NULL CHECK (monto > 0),
          moneda         TEXT          NOT NULL DEFAULT 'ARS',
          frecuencia     TEXT          NOT NULL DEFAULT 'unica',
          banco_origen   TEXT          NOT NULL DEFAULT '',
          comprobante    TEXT          NOT NULL DEFAULT '',
          notas          TEXT          NOT NULL DEFAULT ''
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS transferencias_fecha_idx ON transferencias (fecha DESC)`;

      // Agregada en dic. 2026: a qué donantes nuevos ya se les agradeció (ver nuevos.ts).
      // `clave` identifica a la persona ("email:…", "doc:…" o "nombre:…").
      await sql`
        CREATE TABLE IF NOT EXISTS donantes_agradecidos (
          clave          TEXT        PRIMARY KEY,
          agradecido_en  TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;

      // Agregada en dic. 2026: ajustes del panel que se cambian desde Configuración
      // (por ahora, el hash de la contraseña). Clave → valor de texto.
      await sql`
        CREATE TABLE IF NOT EXISTS panel_config (
          clave          TEXT        PRIMARY KEY,
          valor          TEXT        NOT NULL,
          actualizado_en TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
    })().catch((error) => {
      // Si falla, se reintenta en la próxima llamada en vez de quedar cacheado en error.
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

/** Registra la intención de donar, antes de mandar a la persona a Mercado Pago. */
export async function crearDonacionPendiente(datos: {
  nombre: string;
  email: string;
  monto: number;
  frecuencia: FrecuenciaDonacion;
  tipo: string;
  referencia: string;
  origen?: string;
}) {
  await ensureSchema();
  const sql = client();
  await sql`
    INSERT INTO donaciones (nombre, email, monto, frecuencia, tipo, referencia, origen)
    VALUES (
      ${datos.nombre}, ${datos.email}, ${datos.monto}, ${datos.frecuencia},
      ${datos.tipo}, ${datos.referencia}, ${datos.origen ?? null}
    )
  `;
}

/**
 * Aplica el resultado que informa Mercado Pago.
 *
 * Es idempotente a propósito: MP reintenta los webhooks, así que la misma
 * notificación puede llegar varias veces y el resultado tiene que ser el mismo.
 * Si el pago no coincide con ninguna intención registrada (por ejemplo, un cobro
 * hecho desde fuera del sitio), se inserta igual para no perder el registro.
 */
export async function registrarResultadoPago(pago: {
  referencia: string | null;
  paymentId: string;
  estado: EstadoDonacion;
  mpStatus: string;
  monto: number;
  metodoPago: string | null;
  nombre: string;
  email: string;
}) {
  await ensureSchema();
  const sql = client();

  if (pago.referencia) {
    const actualizadas = await sql`
      UPDATE donaciones SET
        estado         = ${pago.estado},
        mp_payment_id  = ${pago.paymentId},
        mp_status      = ${pago.mpStatus},
        metodo_pago    = ${pago.metodoPago},
        monto          = ${pago.monto},
        actualizado_en = now()
      WHERE referencia = ${pago.referencia}
      RETURNING id
    `;
    if (actualizadas.length > 0) return;
  }

  // Pago sin intención previa: se guarda igual, marcado con su propia referencia.
  await sql`
    INSERT INTO donaciones (
      nombre, email, monto, frecuencia, tipo, estado,
      referencia, mp_payment_id, mp_status, metodo_pago, origen
    )
    VALUES (
      ${pago.nombre}, ${pago.email}, ${pago.monto}, 'unica', 'individual', ${pago.estado},
      ${pago.referencia ?? `mp-${pago.paymentId}`}, ${pago.paymentId}, ${pago.mpStatus},
      ${pago.metodoPago}, 'mercadopago'
    )
    ON CONFLICT (mp_payment_id) DO UPDATE SET
      estado         = EXCLUDED.estado,
      mp_status      = EXCLUDED.mp_status,
      actualizado_en = now()
  `;
}

/* ── Aporte mensual ───────────────────────────────────────────────────────── */

/** Registra la intención de un aporte mensual, antes de mandar a la persona a MP. */
export async function crearSuscripcionPendiente(datos: {
  nombre: string;
  email: string;
  monto: number;
  referencia: string;
  origen?: string;
  /** Duración en meses; `null` = sin fecha de fin. */
  meses: number | null;
  fin: Date | null;
}) {
  await ensureSchema();
  const sql = client();
  await sql`
    INSERT INTO suscripciones (nombre, email, monto, referencia, origen, meses, fin)
    VALUES (
      ${datos.nombre}, ${datos.email}, ${datos.monto}, ${datos.referencia}, ${datos.origen ?? null},
      ${datos.meses}, ${datos.fin ? datos.fin.toISOString() : null}
    )
  `;
}

/** ¿Ya tenemos registrada esta suscripción de MP? */
export async function existeSuscripcion(preapprovalId: string) {
  await ensureSchema();
  const sql = client();
  const filas = await sql`SELECT 1 FROM suscripciones WHERE mp_preapproval_id = ${preapprovalId} LIMIT 1`;
  return filas.length > 0;
}

/**
 * Registra un cobro mensual como una donación más, atada a su suscripción.
 *
 * Mercado Pago avisa cada cobro por dos vías (`payment` y
 * `subscription_authorized_payment`). Las dos llegan acá con el mismo id de
 * pago, que es único en la tabla: la segunda actualiza la fila de la primera en
 * vez de duplicar la plata.
 */
export async function registrarCobroSuscripcion(cobro: {
  paymentId: string;
  preapprovalId: string | null;
  /** Nuestra referencia, si MP la devuelve: sirve si el cobro llega antes que el alta. */
  referencia: string | null;
  estado: EstadoDonacion;
  mpStatus: string;
  monto: number;
  metodoPago: string | null;
  /** Datos del pagador según MP, por si la suscripción no está registrada. */
  nombre: string;
  email: string;
}) {
  await ensureSchema();
  const sql = client();

  // Nombre y email los dejó la persona en el formulario: se toman de su suscripción.
  // Primero por el id de MP. Por referencia solo si no hay otra cosa: las
  // suscripciones de un mismo plan de MP comparten referencia.
  const [suscripcion] = await sql`
    SELECT nombre, email, origen, mp_preapproval_id FROM suscripciones
    WHERE mp_preapproval_id = ${cobro.preapprovalId ?? ""} OR referencia = ${cobro.referencia ?? ""}
    ORDER BY (mp_preapproval_id = ${cobro.preapprovalId ?? ""}) DESC NULLS LAST
    LIMIT 1
  `;
  const preapprovalId = cobro.preapprovalId ?? suscripcion?.mp_preapproval_id ?? null;

  await sql`
    INSERT INTO donaciones (
      nombre, email, monto, frecuencia, tipo, estado, referencia,
      mp_payment_id, mp_status, metodo_pago, origen, mp_preapproval_id
    )
    VALUES (
      ${suscripcion?.nombre ?? cobro.nombre}, ${suscripcion?.email ?? cobro.email},
      ${cobro.monto}, 'mensual', 'individual', ${cobro.estado}, ${`mp-${cobro.paymentId}`},
      ${cobro.paymentId}, ${cobro.mpStatus}, ${cobro.metodoPago},
      ${suscripcion?.origen ?? "mercadopago"}, ${preapprovalId}
    )
    ON CONFLICT (mp_payment_id) DO UPDATE SET
      estado            = EXCLUDED.estado,
      mp_status         = EXCLUDED.mp_status,
      metodo_pago       = COALESCE(EXCLUDED.metodo_pago, donaciones.metodo_pago),
      mp_preapproval_id = COALESCE(donaciones.mp_preapproval_id, EXCLUDED.mp_preapproval_id),
      actualizado_en    = now()
  `;
}

/** ¿Esta referencia es de un aporte mensual? Red de seguridad del webhook de pagos. */
export async function esReferenciaDeSuscripcion(referencia: string) {
  await ensureSchema();
  const sql = client();
  const filas = await sql`SELECT 1 FROM suscripciones WHERE referencia = ${referencia} LIMIT 1`;
  return filas.length > 0;
}

/* ── Transferencias cargadas a mano ────────────────────────────────────────── */

/**
 * La fecha se lee como texto: `pg` convierte DATE a un Date a medianoche de la
 * zona del servidor, y al mostrarlo en otra zona puede correrse un día.
 */
export async function listarTransferencias(): Promise<Transferencia[]> {
  await ensureSchema();
  const sql = client();
  const filas = await sql`
    SELECT id, creado_en, actualizado_en, to_char(fecha, 'YYYY-MM-DD') AS fecha, nombre, email,
      documento, monto, moneda, frecuencia, banco_origen, comprobante, notas
    FROM transferencias
    ORDER BY transferencias.fecha DESC, id DESC
  `;
  return filas as unknown as Transferencia[];
}

/**
 * ¿Ya hay otra transferencia con este número de operación? Evita cargar dos
 * veces la misma plata. Sin número no se puede saber, así que no se frena.
 */
export async function comprobanteRepetido(comprobante: string, exceptoId: number | null) {
  if (!comprobante) return false;
  await ensureSchema();
  const sql = client();
  const filas = await sql`
    SELECT 1 FROM transferencias
    WHERE lower(comprobante) = lower(${comprobante}) AND id <> ${exceptoId ?? 0}
    LIMIT 1
  `;
  return filas.length > 0;
}

export async function crearTransferencia(datos: DatosTransferencia) {
  await ensureSchema();
  const sql = client();
  const [fila] = await sql`
    INSERT INTO transferencias (
      fecha, nombre, email, documento, monto, frecuencia, banco_origen, comprobante, notas
    )
    VALUES (
      ${datos.fecha}, ${datos.nombre}, ${datos.email}, ${datos.documento}, ${datos.monto},
      ${datos.frecuencia}, ${datos.banco_origen}, ${datos.comprobante}, ${datos.notas}
    )
    RETURNING id
  `;
  return Number(fila.id);
}

/** Corrige una transferencia ya cargada. Devuelve false si no existe. */
export async function actualizarTransferencia(id: number, datos: DatosTransferencia) {
  await ensureSchema();
  const sql = client();
  const filas = await sql`
    UPDATE transferencias SET
      fecha          = ${datos.fecha},
      nombre         = ${datos.nombre},
      email          = ${datos.email},
      documento      = ${datos.documento},
      monto          = ${datos.monto},
      frecuencia     = ${datos.frecuencia},
      banco_origen   = ${datos.banco_origen},
      comprobante    = ${datos.comprobante},
      notas          = ${datos.notas},
      actualizado_en = now()
    WHERE id = ${id}
    RETURNING id
  `;
  return filas.length > 0;
}

/** Borra una transferencia cargada por error. Devuelve false si no existe. */
export async function borrarTransferencia(id: number) {
  await ensureSchema();
  const sql = client();
  const filas = await sql`DELETE FROM transferencias WHERE id = ${id} RETURNING id`;
  return filas.length > 0;
}

/* ── Importación del historial de Mercado Pago ────────────────────────────── */

/**
 * Carga un pago viejo de Mercado Pago (de antes de este sitio), con su fecha
 * original. Idempotente: el id de pago es único, así que correr la importación
 * dos veces actualiza el estado en vez de duplicar la plata.
 *
 * La referencia es siempre `mp-<id>`: en MP varios pagos pueden compartir
 * `external_reference` (reintentos de un mismo checkout, cobros de una misma
 * suscripción), y en nuestra tabla la referencia es única.
 */
export async function importarPagoHistorico(pago: {
  paymentId: string;
  /** `external_reference` del pago: si coincide con una donación pendiente del sitio, se completa esa. */
  referencia: string | null;
  creadoEn: string;
  nombre: string;
  email: string;
  monto: number;
  moneda: string;
  frecuencia: FrecuenciaDonacion;
  estado: EstadoDonacion;
  mpStatus: string;
  metodoPago: string | null;
  preapprovalId: string | null;
}) {
  await ensureSchema();
  const sql = client();

  // Donación iniciada desde este sitio cuyo aviso de MP no llegó (por ejemplo, sin
  // webhook): se completa la fila que ya existe, con el nombre que dejó la persona.
  if (pago.referencia && pago.frecuencia === "unica") {
    const completadas = await sql`
      UPDATE donaciones SET
        estado         = ${pago.estado},
        mp_payment_id  = ${pago.paymentId},
        mp_status      = ${pago.mpStatus},
        metodo_pago    = ${pago.metodoPago},
        monto          = ${pago.monto},
        actualizado_en = now()
      WHERE referencia = ${pago.referencia} AND mp_payment_id IS NULL
      RETURNING id
    `;
    if (completadas.length > 0) return;
  }

  await sql`
    INSERT INTO donaciones (
      creado_en, actualizado_en, nombre, email, monto, moneda, frecuencia, tipo, estado,
      referencia, mp_payment_id, mp_status, metodo_pago, origen, mp_preapproval_id
    )
    VALUES (
      ${pago.creadoEn}, now(), ${pago.nombre}, ${pago.email}, ${pago.monto}, ${pago.moneda},
      ${pago.frecuencia}, 'individual', ${pago.estado}, ${`mp-${pago.paymentId}`},
      ${pago.paymentId}, ${pago.mpStatus}, ${pago.metodoPago}, 'importado-mp', ${pago.preapprovalId}
    )
    ON CONFLICT (mp_payment_id) DO UPDATE SET
      estado            = EXCLUDED.estado,
      mp_status         = EXCLUDED.mp_status,
      metodo_pago       = COALESCE(donaciones.metodo_pago, EXCLUDED.metodo_pago),
      mp_preapproval_id = COALESCE(EXCLUDED.mp_preapproval_id, donaciones.mp_preapproval_id),
      -- Un nombre real le gana a "Sin nombre", nunca al revés.
      nombre            = CASE WHEN donaciones.nombre = 'Sin nombre' THEN EXCLUDED.nombre ELSE donaciones.nombre END,
      actualizado_en    = now()
  `;
}

/**
 * Guarda una suscripción de Mercado Pago tal como está en MP: alta, cambio de
 * estado o una suscripción que no teníamos (con su fecha de alta, nombre y
 * duración). La usan el webhook y el script de importación. Idempotente.
 *
 * Se identifica solo por el id de MP: las suscripciones de un mismo plan de MP
 * (Padrinazgo) comparten `external_reference`, así que buscar por ella fusionaría
 * suscripciones distintas en una sola.
 */
export async function guardarSuscripcionDeMP(datos: {
  preapprovalId: string;
  /** `external_reference`: solo se usa para completar un aporte pendiente del sitio sin id de MP. */
  referencia: string | null;
  creadoEn: string;
  nombre: string;
  email: string;
  /** `null` si MP no lo informa: se conserva el que ya estaba. */
  monto: number | null;
  moneda: string;
  estado: EstadoSuscripcion;
  mpStatus: string;
  meses: number | null;
  fin: string | null;
  /** Solo para las que se insertan: "mercadopago" (webhook) o "importado-mp" (script). */
  origen?: string;
}) {
  await ensureSchema();
  const sql = client();

  const actualizadas = await sql`
    UPDATE suscripciones SET
      estado            = ${datos.estado},
      mp_preapproval_id = ${datos.preapprovalId},
      mp_status         = ${datos.mpStatus},
      monto             = COALESCE(${datos.monto}, monto),
      nombre            = CASE WHEN nombre = 'Sin nombre' THEN ${datos.nombre} ELSE nombre END,
      email             = CASE WHEN email = '' THEN ${datos.email} ELSE email END,
      actualizado_en    = now()
    WHERE mp_preapproval_id = ${datos.preapprovalId}
      -- Aporte iniciado desde este sitio que todavía no tiene id de MP. Las referencias
      -- del sitio son únicas, a diferencia de las de los planes de MP.
      OR (${datos.referencia}::text IS NOT NULL AND referencia = ${datos.referencia} AND mp_preapproval_id IS NULL)
    RETURNING id
  `;
  if (actualizadas.length > 0) return;

  await sql`
    INSERT INTO suscripciones (
      creado_en, actualizado_en, nombre, email, monto, moneda, estado, referencia,
      mp_preapproval_id, mp_status, origen, meses, fin
    )
    VALUES (
      ${datos.creadoEn}, now(), ${datos.nombre}, ${datos.email}, ${datos.monto ?? 0}, ${datos.moneda},
      ${datos.estado}, ${`mp-${datos.preapprovalId}`}, ${datos.preapprovalId},
      ${datos.mpStatus}, ${datos.origen ?? "importado-mp"}, ${datos.meses}, ${datos.fin}
    )
    ON CONFLICT (mp_preapproval_id) DO UPDATE SET
      estado         = EXCLUDED.estado,
      mp_status      = EXCLUDED.mp_status,
      actualizado_en = now()
  `;
}

/* ── Agradecimientos a donantes nuevos ────────────────────────────────────── */

/** Clave del donante → cuándo se le agradeció (ISO). */
export async function listarAgradecidos(): Promise<Record<string, string>> {
  await ensureSchema();
  const sql = client();
  const filas = await sql`SELECT clave, agradecido_en FROM donantes_agradecidos`;
  return Object.fromEntries(filas.map((f) => [String(f.clave), new Date(f.agradecido_en).toISOString()]));
}

/** Marca (o desmarca) que ya se le escribió a un donante nuevo. */
export async function marcarAgradecido(clave: string, agradecido: boolean) {
  await ensureSchema();
  const sql = client();
  if (agradecido) {
    await sql`
      INSERT INTO donantes_agradecidos (clave) VALUES (${clave})
      ON CONFLICT (clave) DO NOTHING
    `;
  } else {
    await sql`DELETE FROM donantes_agradecidos WHERE clave = ${clave}`;
  }
}

/* ── Ajustes del panel ────────────────────────────────────────────────────── */

/** Un ajuste guardado desde Configuración, o `null` si nunca se cambió. */
export async function leerAjustePanel(
  clave: string
): Promise<{ valor: string; actualizadoEn: string } | null> {
  await ensureSchema();
  const sql = client();
  const [fila] = await sql`SELECT valor, actualizado_en FROM panel_config WHERE clave = ${clave}`;
  if (!fila) return null;
  return { valor: String(fila.valor), actualizadoEn: new Date(fila.actualizado_en).toISOString() };
}

export async function guardarAjustePanel(clave: string, valor: string) {
  await ensureSchema();
  const sql = client();
  await sql`
    INSERT INTO panel_config (clave, valor) VALUES (${clave}, ${valor})
    ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, actualizado_en = now()
  `;
}

/** Cierra el pool: lo usan los scripts de línea de comandos al terminar. */
export async function cerrarConexion() {
  await globalPool.__pielDonacionesPool?.end();
  globalPool.__pielDonacionesPool = undefined;
}

/* ── Lectura para el panel ────────────────────────────────────────────────── */

/*
 * El panel muestra solo lo que Mercado Pago conoce: donaciones con id de pago y
 * aportes mensuales autorizados alguna vez (con id de suscripción y que no estén
 * "pendiente"). Un aporte pendiente es alguien que llegó a MP y lo cerró sin
 * autorizar: no hay compromiso ni plata, así que no se muestra. Las filas que se crean al tocar
 * "Donar" (ver crearDonacionPendiente) quedan en la base para guardar el nombre
 * y la duración elegidos, pero si la persona cierra MP sin pagar nunca reciben
 * un id y no aparecen. Un pago en efectivo o transferencia sin acreditar sí
 * tiene id: se ve como "pendiente", que es lo que es.
 *
 * Las transferencias cargadas a mano (tabla `transferencias`) se suman a los
 * totales, al gráfico por mes, a los estados y a los medios de pago, como
 * pagos aprobados.
 */

export interface ResumenDonaciones {
  totalAprobadoMes: number;
  cantidadAprobadaMes: number;
  totalAprobadoHistorico: number;
  cantidadPendiente: number;
  suscripcionesActivas: number;
  /** Lo que suman por mes los aportes mensuales activos. */
  aporteMensualActivo: number;
}

/** Totales para las tarjetas de arriba del panel. */
export async function obtenerResumen(): Promise<ResumenDonaciones> {
  await ensureSchema();
  const sql = client();
  const [[fila], [mensual], [transferido]] = await Promise.all([
    sql`
      SELECT
        COALESCE(SUM(monto) FILTER (
          WHERE estado = 'aprobada' AND creado_en >= date_trunc('month', now())
        ), 0) AS total_mes,
        COUNT(*) FILTER (
          WHERE estado = 'aprobada' AND creado_en >= date_trunc('month', now())
        ) AS cantidad_mes,
        COALESCE(SUM(monto) FILTER (WHERE estado = 'aprobada'), 0) AS total_historico,
        COUNT(*) FILTER (WHERE estado = 'pendiente') AS pendientes
      FROM donaciones
      WHERE mp_payment_id IS NOT NULL
    `,
    sql`
      SELECT COUNT(*) AS activas, COALESCE(SUM(monto), 0) AS monto_activo
      FROM suscripciones
      WHERE estado = 'activa'
    `,
    sql`
      SELECT
        COALESCE(SUM(monto) FILTER (WHERE fecha >= date_trunc('month', now())::date), 0) AS total_mes,
        COUNT(*) FILTER (WHERE fecha >= date_trunc('month', now())::date) AS cantidad_mes,
        COALESCE(SUM(monto), 0) AS total_historico
      FROM transferencias
    `,
  ]);

  return {
    totalAprobadoMes: Number(fila.total_mes) + Number(transferido.total_mes),
    cantidadAprobadaMes: Number(fila.cantidad_mes) + Number(transferido.cantidad_mes),
    totalAprobadoHistorico: Number(fila.total_historico) + Number(transferido.total_historico),
    cantidadPendiente: Number(fila.pendientes),
    suscripcionesActivas: Number(mensual.activas),
    aporteMensualActivo: Number(mensual.monto_activo),
  };
}

/** Un mes del gráfico de recaudación. `mes` es "AAAA-MM". */
export interface MesRecaudacion {
  mes: string;
  /** Aprobado en donaciones únicas. */
  unica: number;
  /** Aprobado en cobros de aportes mensuales. */
  mensual: number;
  cantidad: number;
  /** Aportes mensuales dados de alta ese mes (cualquier estado actual). */
  altasSuscripcion: number;
}

export interface Agrupado {
  clave: string;
  cantidad: number;
  monto: number;
}

export interface EstadisticasDonaciones {
  /** Últimos 12 meses, del más viejo al actual, incluidos los meses sin datos. */
  meses: MesRecaudacion[];
  /** Todas las donaciones, por estado. */
  porEstado: Agrupado[];
  /** Donaciones aprobadas, por medio de pago. */
  porMedio: Agrupado[];
  /** Aportes mensuales, por estado. */
  suscripcionesPorEstado: Agrupado[];
}

/** Series y distribuciones para los gráficos del tablero de donaciones. */
export async function obtenerEstadisticas(): Promise<EstadisticasDonaciones> {
  await ensureSchema();
  const sql = client();

  // generate_series arma los 12 meses aunque alguno no tenga donaciones, así el
  // gráfico no saltea meses. Se usa el mismo reloj de la base que el resumen.
  const [meses, altas, porEstado, porMedio, suscripcionesPorEstado] = await Promise.all([
    sql`
      SELECT
        to_char(m.mes, 'YYYY-MM') AS mes,
        COALESCE(SUM(d.monto) FILTER (WHERE d.frecuencia = 'unica'), 0) AS unica,
        COALESCE(SUM(d.monto) FILTER (WHERE d.frecuencia = 'mensual'), 0) AS mensual,
        COUNT(d.id) AS cantidad
      FROM generate_series(
        date_trunc('month', now()) - interval '11 months',
        date_trunc('month', now()),
        interval '1 month'
      ) AS m(mes)
      LEFT JOIN (
        SELECT id, creado_en AS cuando, monto, frecuencia FROM donaciones WHERE estado = 'aprobada'
        UNION ALL
        SELECT id, fecha::timestamptz, monto, frecuencia FROM transferencias
      ) d
        ON d.cuando >= m.mes
        AND d.cuando < m.mes + interval '1 month'
      GROUP BY m.mes
      ORDER BY m.mes
    `,
    sql`
      SELECT to_char(date_trunc('month', creado_en), 'YYYY-MM') AS mes, COUNT(*) AS altas
      FROM suscripciones
      WHERE mp_preapproval_id IS NOT NULL AND estado <> 'pendiente'
        AND creado_en >= date_trunc('month', now()) - interval '11 months'
      GROUP BY 1
    `,
    sql`
      SELECT estado AS clave, COUNT(*) AS cantidad, COALESCE(SUM(monto), 0) AS monto
      FROM (
        SELECT estado, monto FROM donaciones WHERE mp_payment_id IS NOT NULL
        UNION ALL
        SELECT 'aprobada', monto FROM transferencias
      ) t
      GROUP BY estado
    `,
    sql`
      SELECT clave, COUNT(*) AS cantidad, COALESCE(SUM(monto), 0) AS monto
      FROM (
        SELECT COALESCE(NULLIF(metodo_pago, ''), 'sin_dato') AS clave, monto
        FROM donaciones WHERE estado = 'aprobada'
        UNION ALL
        SELECT ${MEDIO_TRANSFERENCIA}::text, monto FROM transferencias
      ) t
      GROUP BY 1 ORDER BY 3 DESC
    `,
    sql`
      SELECT estado AS clave, COUNT(*) AS cantidad, COALESCE(SUM(monto), 0) AS monto
      FROM suscripciones WHERE mp_preapproval_id IS NOT NULL AND estado <> 'pendiente' GROUP BY estado
    `,
  ]);

  const altasPorMes = new Map(altas.map((fila) => [String(fila.mes), Number(fila.altas)]));
  const agrupado = (filas: Fila[]): Agrupado[] =>
    filas.map((fila) => ({
      clave: String(fila.clave),
      cantidad: Number(fila.cantidad),
      monto: Number(fila.monto),
    }));

  return {
    meses: meses.map((fila) => ({
      mes: String(fila.mes),
      unica: Number(fila.unica),
      mensual: Number(fila.mensual),
      cantidad: Number(fila.cantidad),
      altasSuscripcion: altasPorMes.get(String(fila.mes)) ?? 0,
    })),
    porEstado: agrupado(porEstado),
    porMedio: agrupado(porMedio),
    suscripcionesPorEstado: agrupado(suscripcionesPorEstado),
  };
}

/** Todos los aportes mensuales para el panel, del más nuevo al más viejo. */
export async function listarSuscripciones(): Promise<Suscripcion[]> {
  await ensureSchema();
  const sql = client();
  const filas = await sql`
    SELECT * FROM suscripciones
    WHERE mp_preapproval_id IS NOT NULL AND estado <> 'pendiente'
    ORDER BY creado_en DESC
  `;
  return filas as unknown as Suscripcion[];
}

/**
 * Todas las donaciones para la tabla del panel, de la más nueva a la más vieja.
 * Sin límite: la tabla las pagina y filtra en el navegador, y el Excel las
 * exporta completas.
 */
export async function listarDonaciones(): Promise<Donacion[]> {
  await ensureSchema();
  const sql = client();
  const filas = await sql`
    SELECT * FROM donaciones
    WHERE mp_payment_id IS NOT NULL
    ORDER BY creado_en DESC
  `;
  return filas as unknown as Donacion[];
}
