import { createHash, randomBytes, scrypt, timingSafeEqual, type BinaryLike, type ScryptOptions } from "node:crypto";
import { guardarAjustePanel, isDonationsDbConfigured, leerAjustePanel } from "@/lib/donaciones/db";
import { isDemoMode } from "@/lib/donaciones/demo";

/**
 * Contraseña del panel.
 *
 * Al principio sale de la variable `ADMIN_PASSWORD` del App Service. Cuando se
 * cambia desde Configuración, se guarda un hash scrypt en la base (tabla
 * `panel_config`) y desde ese momento manda la base: la variable deja de servir.
 *
 * Va en la base y no en Blob Storage porque el contenedor del panel es de
 * lectura pública: un hash ahí se podría descargar e intentar romper offline.
 *
 * Solo corre en Node (usa node:crypto y la base). El middleware no lo importa:
 * la cookie de sesión se valida aparte, en `auth.ts`.
 *
 * Si alguien se olvida la contraseña nueva: borrar la fila
 * `DELETE FROM panel_config WHERE clave = 'admin_password'` y vuelve a valer
 * `ADMIN_PASSWORD` (ver PANEL-PIEL.md).
 */

const CLAVE = "admin_password";
export const MIN_LENGTH = 10;

const KEY_LENGTH = 64;
const SCRYPT_OPTIONS: ScryptOptions = { N: 16384, r: 8, p: 1 };

function scryptAsync(password: BinaryLike, salt: BinaryLike, length: number, options: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, length, options, (error, key) => (error ? reject(error) : resolve(key)))
  );
}

/** `scrypt$N$r$p$sal$hash`, en base64url: guarda los parámetros para poder subirlos más adelante. */
async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, KEY_LENGTH, SCRYPT_OPTIONS);
  const { N, r, p } = SCRYPT_OPTIONS;
  return ["scrypt", N, r, p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

async function verifyHash(password: string, stored: string) {
  const [algo, N, r, p, salt, hash] = stored.split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const key = await scryptAsync(password, Buffer.from(salt, "base64url"), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return timingSafeEqual(key, expected);
}

/**
 * Comparación en tiempo constante entre textos de cualquier largo: se comparan
 * sus SHA-256, que siempre miden lo mismo.
 */
function safeEqualText(a: string, b: string) {
  const digest = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(a), digest(b));
}

/* En modo demo (dev sin base) el cambio vive en memoria hasta reiniciar `next dev`. */
const demoGlobal = globalThis as unknown as { __pielDemoPassword?: { valor: string; actualizadoEn: string } };

async function storedPassword() {
  if (isDemoMode()) return demoGlobal.__pielDemoPassword ?? null;
  if (!isDonationsDbConfigured()) return null;
  return leerAjustePanel(CLAVE);
}

/** Se puede cambiar la contraseña solo si hay dónde guardarla. */
export function canChangePassword() {
  return isDemoMode() || isDonationsDbConfigured();
}

/** De dónde sale la contraseña vigente, para mostrarlo en Configuración. */
export async function passwordStatus(): Promise<{ origen: "panel" | "variable"; actualizadoEn: string | null }> {
  const stored = await storedPassword();
  return stored ? { origen: "panel", actualizadoEn: stored.actualizadoEn } : { origen: "variable", actualizadoEn: null };
}

async function checkPassword(password: string) {
  const stored = await storedPassword();
  if (stored) return verifyHash(password, stored.valor);
  const expected = process.env.ADMIN_PASSWORD;
  return Boolean(expected) && safeEqualText(password, expected!);
}

/**
 * Valida usuario y contraseña. Si la base está configurada pero no responde,
 * tira error (el login avisa) en vez de caer a la variable de entorno: si no,
 * una caída de la base volvería a habilitar la contraseña vieja.
 */
export async function checkCredentials(user: string, password: string) {
  const expectedUser = process.env.ADMIN_USER;
  if (!expectedUser) return false;
  // Se evalúan las dos comparaciones siempre, para no revelar cuál falló.
  const okUser = safeEqualText(user, expectedUser);
  const okPassword = await checkPassword(password);
  return okUser && okPassword;
}

export type ChangeResult = { ok: true } | { ok: false; error: string; status: number };

export async function changePassword(actual: string, nueva: string): Promise<ChangeResult> {
  if (!canChangePassword()) {
    return {
      ok: false,
      status: 503,
      error: "Falta conectar la base de datos (DATABASE_URL): la contraseña no se puede cambiar desde el panel.",
    };
  }
  if (!(await checkPassword(actual))) {
    return { ok: false, status: 400, error: "La contraseña actual no es correcta." };
  }
  if (nueva.length < MIN_LENGTH) {
    return { ok: false, status: 400, error: `La contraseña nueva tiene que tener al menos ${MIN_LENGTH} caracteres.` };
  }
  if (nueva.length > 200) {
    return { ok: false, status: 400, error: "La contraseña nueva es demasiado larga." };
  }
  if (nueva === actual) {
    return { ok: false, status: 400, error: "La contraseña nueva tiene que ser distinta de la actual." };
  }

  const valor = await hashPassword(nueva);
  if (isDemoMode()) {
    demoGlobal.__pielDemoPassword = { valor, actualizadoEn: new Date().toISOString() };
  } else {
    await guardarAjustePanel(CLAVE, valor);
  }
  return { ok: true };
}
