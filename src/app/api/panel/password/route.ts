import { NextResponse } from "next/server";
import { SESSION_COOKIE, createSession, sessionCookieOptions } from "@/lib/admin/auth";
import { changePassword } from "@/lib/admin/password";

/**
 * Cambia la contraseña del panel. La sesión la valida el middleware, como en
 * todo `/api/panel/*`; además se pide la contraseña actual, por si alguien deja
 * el panel abierto en una computadora compartida.
 *
 * POST { actual: string, nueva: string }
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const actual = typeof body?.actual === "string" ? body.actual : "";
  const nueva = typeof body?.nueva === "string" ? body.nueva : "";
  if (!actual || !nueva) {
    return NextResponse.json({ error: "Completá la contraseña actual y la nueva." }, { status: 400 });
  }

  try {
    const result = await changePassword(actual, nueva);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  } catch (caught) {
    console.error("[panel] error cambiando la contraseña", caught);
    return NextResponse.json({ error: "No se pudo guardar. Probá de nuevo en un momento." }, { status: 500 });
  }

  // Sesión nueva de 8 horas a partir del cambio.
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await createSession(), sessionCookieOptions);
  return response;
}
