import { NextResponse } from "next/server";
import { isDonationsDbConfigured, marcarAgradecido } from "@/lib/donaciones/db";
import { demoAgradecidos, isDemoMode } from "@/lib/donaciones/demo";

/**
 * Marca o desmarca que ya se le agradeció a un donante nuevo.
 * La sesión la valida el middleware, como en todo `/api/panel/*`.
 *
 * POST { clave: "email:…", agradecido: true | false }
 */

const CLAVE = /^(email|doc|nombre):.{1,300}$/;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const clave = typeof body?.clave === "string" ? body.clave : "";
  const agradecido = body?.agradecido;
  if (!CLAVE.test(clave) || typeof agradecido !== "boolean") {
    return NextResponse.json({ error: "Donante inválido." }, { status: 400 });
  }

  if (isDemoMode()) {
    const memoria = demoAgradecidos();
    if (agradecido) memoria[clave] ??= new Date().toISOString();
    else delete memoria[clave];
    return NextResponse.json({ ok: true });
  }

  if (!isDonationsDbConfigured()) {
    return NextResponse.json(
      { error: "Falta conectar la base de datos (DATABASE_URL): no se puede guardar." },
      { status: 503 }
    );
  }

  try {
    await marcarAgradecido(clave, agradecido);
    return NextResponse.json({ ok: true });
  } catch (caught) {
    console.error("[panel] error guardando agradecimiento", caught);
    return NextResponse.json({ error: "No se pudo guardar. Probá de nuevo en un momento." }, { status: 500 });
  }
}
