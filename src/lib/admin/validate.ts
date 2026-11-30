import { SCHEMAS } from "@/lib/admin/schemas";
import type { CollectionName } from "@/lib/admin/types";

/**
 * Reglas de cada sección del panel. Las usa el formulario (para marcar el campo) y
 * el servidor (para no guardar nada que rompa el sitio): una sola fuente para los dos.
 */
export interface Problem {
  /** Registro al que pertenece. Vacío = problema de la lista entera. */
  id: string;
  key: string;
  message: string;
}

type Row = Record<string, unknown>;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export function isWebLink(value: string) {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

/** Página del sitio ("/contacto"), web, mail o teléfono. Deja afuera `javascript:`. */
export function isSafeLink(value: string) {
  if (/^\/(?![/\\])/.test(value)) return true;
  if (/^(mailto|tel):\S+$/i.test(value)) return true;
  return isWebLink(value);
}

/**
 * Imagen que el sitio puede mostrar: un archivo de `public/` o una subida desde el
 * panel. Con cualquier otro host, `next/image` tira error y se cae la página entera.
 */
export function isAllowedImage(value: string) {
  if (/^\/(?![/\\])/.test(value)) return true;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && url.hostname.endsWith(".blob.core.windows.net")) return true;
    // Azurite, el emulador de Azure Blob para desarrollo.
    return process.env.NODE_ENV !== "production" && url.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

const IMAGE_ERROR = "La imagen no es válida: volvé a subirla.";

export function validateCollection(collection: CollectionName, data: unknown): Problem[] {
  if (!Array.isArray(data)) {
    return [{ id: "", key: "", message: "Los datos tienen que ser una lista." }];
  }
  const malformed = data.some(
    (row) => typeof row !== "object" || row === null || !text((row as Row).id)
  );
  if (malformed) return [{ id: "", key: "", message: "Hay un registro con un formato inválido." }];

  const rows = data as Row[];
  if (collection === "hero") return validateHero(rows);
  if (collection === "equipo") return validateTeam(rows);

  const { fields } = SCHEMAS[collection];
  return rows.flatMap((row) =>
    fields.flatMap((field): Problem[] => {
      const value = text(row[field.key]);
      const fail = (message: string) => [{ id: text(row.id), key: field.key, message }];

      if (!value) return field.optional ? [] : fail(`Completá este campo: ${field.label}.`);
      if (field.type === "url" && !isWebLink(value)) {
        return fail("Tiene que ser una dirección completa, que empiece con https://");
      }
      if (field.type === "image" && !isAllowedImage(value)) return fail(IMAGE_ERROR);
      if (field.options && !field.options.some((option) => option.value === value)) {
        return fail(`Elegí una opción: ${field.label}.`);
      }
      return [];
    })
  );
}

function validateHero(rows: Row[]): Problem[] {
  if (rows.length === 0) {
    return [{ id: "", key: "", message: "La portada tiene que tener al menos una diapositiva." }];
  }

  return rows.flatMap((row) => {
    const problems: Problem[] = [];
    const fail = (key: string, message: string) =>
      problems.push({ id: text(row.id), key, message });

    if (!text(row.image)) fail("image", "Falta la foto de la diapositiva.");
    else if (!isAllowedImage(text(row.image))) fail("image", IMAGE_ERROR);

    if (!text(row.title)) fail("title", "Falta el título de la diapositiva.");

    if (text(row.ctaLabel) && !text(row.ctaHref)) fail("ctaHref", "Elegí a dónde lleva el botón.");
    else if (text(row.ctaHref) && !isSafeLink(text(row.ctaHref))) {
      fail("ctaHref", "Tiene que empezar con / (una página del sitio) o con https://");
    }

    if (!/^\d{1,3}% \d{1,3}%$/.test(text(row.position))) {
      fail("position", "El encuadre de la foto no es válido.");
    }
    if (!["left", "right"].includes(text(row.align))) fail("align", "Elegí de qué lado va el texto.");
    if (!["normal", "donar"].includes(text(row.ctaStyle))) {
      fail("ctaStyle", "Elegí el estilo del botón.");
    }
    return problems;
  });
}

function validateTeam(groups: Row[]): Problem[] {
  return groups.flatMap((group) => {
    const problems: Problem[] = [];
    if (!text(group.title)) {
      problems.push({ id: text(group.id), key: "title", message: "Esta área no tiene nombre." });
    }
    if (!Array.isArray(group.members)) {
      problems.push({ id: text(group.id), key: "", message: "Hay un área con un formato inválido." });
      return problems;
    }

    for (const member of group.members as Row[]) {
      const id = text(member?.id);
      if (!text(member?.name)) problems.push({ id, key: "name", message: "Falta el nombre." });
      if (!text(member?.role)) problems.push({ id, key: "role", message: "Falta la especialidad." });
      if (text(member?.photo) && !isAllowedImage(text(member?.photo))) {
        problems.push({ id, key: "photo", message: IMAGE_ERROR });
      }
    }
    return problems;
  });
}
