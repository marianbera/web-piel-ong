/** Lado mayor con el que se publica una foto: sobra para una portada a pantalla completa. */
const MAX_SIDE = 2400;
/** El límite del servidor (`api/panel/upload`). */
const MAX_BYTES = 5 * 1024 * 1024;

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Deja una imagen lista para publicar, sin que quien la sube tenga que saber de pesos
 * ni de píxeles: la achica si es enorme (una foto de celular pesa más de 5 MB) y la
 * vuelve a codificar.
 *
 * Al recodificarla se van los metadatos. Importa: las fotos de celular traen la
 * ubicación GPS de donde se sacaron, y acá son de pacientes y familias.
 */
export async function prepareImage(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    // `from-image`: respeta la rotación del celular antes de perder los metadatos.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const heic = /\.hei[cf]$/i.test(file.name) || /hei[cf]/.test(file.type);
    throw new Error(
      heic
        ? "Es una foto en formato HEIC (iPhone) y este navegador no la puede leer. Pasala a JPG y probá de nuevo."
        : "Este archivo no es una imagen que se pueda usar. Probá con un JPG, PNG o WEBP."
    );
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo procesar la imagen en este navegador.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // PNG y WEBP pueden tener transparencia (logos); lo demás va a JPG.
  const keepsAlpha = file.type === "image/png" || file.type === "image/webp";
  let blob = keepsAlpha
    ? await toBlob(canvas, file.type, 0.9)
    : await toBlob(canvas, "image/jpeg", 0.86);

  // Una foto guardada como PNG puede seguir siendo pesada: WEBP conserva la transparencia.
  if (blob && blob.size > MAX_BYTES) blob = await toBlob(canvas, "image/webp", 0.85);
  if (!blob) throw new Error("No se pudo procesar la imagen. Probá con otra.");
  if (blob.size > MAX_BYTES) throw new Error("La imagen es demasiado pesada. Probá con una más chica.");

  return new File([blob], file.name, { type: blob.type });
}
