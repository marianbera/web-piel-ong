import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { cacheTag, write } from "@/lib/admin/store";
import { COLLECTIONS, type CollectionName } from "@/lib/admin/types";

/** Páginas públicas que hay que refrescar cuando cambia cada colección. */
const AFFECTED_PATHS: Record<CollectionName, string[]> = {
  hero: ["/"],
  equipo: ["/quienes-somos/equipo"],
  prensa: ["/quienes-somos/prensa"],
  historias: ["/historias"],
  logos: ["/quienes-somos/nosotros", "/se-parte/empresas"],
  premios: ["/quienes-somos/premios"],
  "obras-sociales": ["/como-acceder/obras-sociales"],
};

/** El hero no puede quedar vacío ni con diapositivas a medio cargar. */
function validateHero(data: unknown[]): string | null {
  if (data.length === 0) return "El carrusel tiene que tener al menos una diapositiva.";
  for (const [i, raw] of data.entries()) {
    const slide = (raw ?? {}) as Record<string, unknown>;
    const n = i + 1;
    if (typeof slide.image !== "string" || !slide.image.trim())
      return `A la diapositiva ${n} le falta la foto.`;
    if (typeof slide.title !== "string" || !slide.title.trim())
      return `A la diapositiva ${n} le falta el título.`;
    if (typeof slide.ctaLabel === "string" && slide.ctaLabel.trim()) {
      const href = typeof slide.ctaHref === "string" ? slide.ctaHref.trim() : "";
      if (!href.startsWith("/") && !/^https?:\/\//.test(href))
        return `El link del botón de la diapositiva ${n} tiene que empezar con / o con https://.`;
    }
  }
  return null;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const collection = body?.collection as CollectionName | undefined;

  if (!collection || !COLLECTIONS.includes(collection)) {
    return NextResponse.json({ error: "Colección desconocida." }, { status: 400 });
  }
  if (!Array.isArray(body.data)) {
    return NextResponse.json({ error: "Los datos tienen que ser una lista." }, { status: 400 });
  }

  if (collection === "hero") {
    const problem = validateHero(body.data);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  }

  try {
    await write(collection, body.data);
  } catch (error) {
    console.error("[panel] error al guardar", collection, error);
    const message =
      error instanceof Error && error.message.includes("almacenamiento")
        ? error.message
        : "No se pudo guardar. Probá de nuevo en un momento.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  revalidateTag(cacheTag(collection));
  for (const path of AFFECTED_PATHS[collection]) revalidatePath(path);
  return NextResponse.json({ ok: true });
}
