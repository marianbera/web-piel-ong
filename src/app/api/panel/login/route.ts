import { NextResponse } from "next/server";
import { SESSION_COOKIE, createSession, sessionCookieOptions } from "@/lib/admin/auth";
import { checkCredentials } from "@/lib/admin/password";

export async function POST(request: Request) {
  const form = await request.formData();
  const user = String(form.get("user") ?? "");
  const password = String(form.get("password") ?? "");

  let ok: boolean;
  try {
    ok = await checkCredentials(user, password);
  } catch (caught) {
    console.error("[panel] no se pudo verificar la contraseña", caught);
    return NextResponse.json(
      { error: "No se pudo verificar la contraseña. Probá de nuevo en un momento." },
      { status: 503 }
    );
  }

  if (!ok) {
    return NextResponse.json({ error: "Usuario o contraseña incorrectos." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await createSession(), sessionCookieOptions);
  return response;
}
