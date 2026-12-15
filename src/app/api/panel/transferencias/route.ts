import { NextResponse } from "next/server";
import {
  actualizarTransferencia,
  borrarTransferencia,
  comprobanteRepetido,
  crearTransferencia,
  isDonationsDbConfigured,
} from "@/lib/donaciones/db";
import { validarTransferencia } from "@/lib/donaciones/transferencias";

/**
 * Alta, corrección y baja de las transferencias que el equipo carga a mano.
 * La sesión la valida el middleware, como en todo `/api/panel/*`.
 *
 * POST crea una (o corrige una, si el cuerpo trae `id`); DELETE la borra (`?id=`).
 */

const sinBase = () =>
  NextResponse.json(
    { error: "Falta conectar la base de datos (DATABASE_URL): no se puede guardar." },
    { status: 503 }
  );

const errorDeBase = (caught: unknown) => {
  console.error("[panel] error guardando transferencia", caught);
  return NextResponse.json({ error: "No se pudo guardar. Probá de nuevo en un momento." }, { status: 500 });
};

const leerId = (valor: unknown) => {
  const id = Number(valor);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

export async function POST(request: Request) {
  if (!isDonationsDbConfigured()) return sinBase();

  const body = await request.json().catch(() => null);
  const resultado = validarTransferencia(body?.data);
  if ("error" in resultado) return NextResponse.json({ error: resultado.error }, { status: 400 });
  const id = body?.id === undefined || body?.id === null ? null : leerId(body.id);
  if (body?.id != null && id === null) {
    return NextResponse.json({ error: "Transferencia inválida." }, { status: 400 });
  }

  try {
    if (await comprobanteRepetido(resultado.datos.comprobante, id)) {
      return NextResponse.json(
        { error: "Ya hay una transferencia cargada con ese número de operación." },
        { status: 409 }
      );
    }
    if (id === null) {
      return NextResponse.json({ ok: true, id: await crearTransferencia(resultado.datos) });
    }
    if (!(await actualizarTransferencia(id, resultado.datos))) {
      return NextResponse.json({ error: "Esa transferencia ya no existe." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id });
  } catch (caught) {
    return errorDeBase(caught);
  }
}

export async function DELETE(request: Request) {
  if (!isDonationsDbConfigured()) return sinBase();

  const id = leerId(new URL(request.url).searchParams.get("id"));
  if (id === null) return NextResponse.json({ error: "Transferencia inválida." }, { status: 400 });

  try {
    if (!(await borrarTransferencia(id))) {
      return NextResponse.json({ error: "Esa transferencia ya no existe." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (caught) {
    return errorDeBase(caught);
  }
}
