import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { cacheTag, write } from "@/lib/admin/store";
import { validarDonar } from "@/lib/admin/donar";

/**
 * Guarda los montos y los datos bancarios de Donar. Va aparte de `/api/panel/save`
 * porque no es una lista sino un solo objeto, con sus propias validaciones.
 * El checkout lee lo mismo, así que desde que se guarda se cobran los montos nuevos.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const resultado = validarDonar(body?.data);
  if ("error" in resultado) {
    return NextResponse.json({ error: resultado.error }, { status: 400 });
  }

  try {
    await write("donar", resultado.config);
  } catch (error) {
    console.error("[panel] error al guardar donar", error);
    const message =
      error instanceof Error && error.message.includes("almacenamiento")
        ? error.message
        : "No se pudo guardar. Probá de nuevo en un momento.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  revalidateTag(cacheTag("donar"));
  revalidatePath("/se-parte/donar");
  return NextResponse.json({ ok: true, config: resultado.config });
}
