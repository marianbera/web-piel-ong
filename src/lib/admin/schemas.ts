import type { CollectionName } from "@/lib/admin/types";

/** Marco de la vista previa de una imagen: el mismo recorte que usa el sitio. */
export type ImageShape = "circle" | "wide" | "square" | "logo";

export interface FieldSchema {
  key: string;
  label: string;
  type: "text" | "textarea" | "url" | "image" | "select";
  placeholder?: string;
  help?: string;
  options?: { value: string; label: string }[];
  optional?: boolean;
  /** Solo para `type: "image"`. */
  shape?: ImageShape;
  /** Ocupa las dos columnas del formulario. */
  wide?: boolean;
}

/** Cómo se nombra cada registro, para que los textos del panel suenen naturales. */
export interface Noun {
  one: string;
  many: string;
}

export interface CollectionSchema {
  title: string;
  description: string;
  /** Página del sitio donde se ve. */
  publicPath: string;
  noun: Noun;
  /** Texto del botón de alta. */
  addLabel: string;
  /** Dónde entra un registro nuevo: arriba en las listas que van de lo nuevo a lo viejo. */
  addTo: "start" | "end";
  /** Campo que se usa como título de cada fila en la lista. */
  titleKey: string;
  /** Campos que se muestran debajo del título, en gris. */
  summaryKeys?: string[];
  /** Campo de imagen que se muestra como miniatura en la lista. */
  imageKey?: string;
  /** Campo `select` por el que se puede filtrar la lista. */
  filterKey?: string;
  fields: FieldSchema[];
}

/**
 * Qué se puede editar desde el panel y con qué campos. Es deliberadamente corto:
 * solo lo que cambia con el tiempo. Los textos institucionales (qué es PIEL, el
 * enfoque, las páginas de contenido) siguen viviendo en el código.
 *
 * Portada (`hero`) y Equipo tienen su propio editor: no son una lista plana.
 */
export const SCHEMAS: Record<Exclude<CollectionName, "equipo" | "hero">, CollectionSchema> = {
  prensa: {
    title: "Prensa",
    description: "Notas y videos sobre PIEL publicados en medios, en el orden de esta lista.",
    publicPath: "/quienes-somos/prensa",
    noun: { one: "publicación", many: "publicaciones" },
    addLabel: "Agregar nota o video",
    addTo: "start",
    titleKey: "title",
    summaryKeys: ["outlet", "date"],
    imageKey: "image",
    filterKey: "kind",
    fields: [
      { key: "title", label: "Título", type: "text", placeholder: "Título de la nota", wide: true },
      { key: "outlet", label: "Medio", type: "text", placeholder: "Clarín, TN, La Nación…" },
      { key: "date", label: "Fecha", type: "text", optional: true, placeholder: "Marzo 2024" },
      {
        key: "href",
        label: "Link",
        type: "url",
        placeholder: "https://…",
        help: "La dirección completa de la nota o del video de YouTube.",
      },
      {
        key: "kind",
        label: "Tipo",
        type: "select",
        options: [
          { value: "nota", label: "Nota escrita" },
          { value: "video", label: "Video" },
        ],
      },
      {
        key: "image",
        label: "Imagen de portada",
        type: "image",
        shape: "wide",
        optional: true,
        wide: true,
        help: "Los videos de YouTube usan su miniatura si no cargás ninguna.",
      },
    ],
  },

  historias: {
    title: "Historias reales",
    description: "Testimonios de familias que pasaron por PIEL.",
    publicPath: "/historias",
    noun: { one: "historia", many: "historias" },
    addLabel: "Agregar historia",
    addTo: "start",
    titleKey: "name",
    summaryKeys: ["text"],
    imageKey: "photo",
    fields: [
      {
        key: "name",
        label: "Nombre",
        type: "text",
        placeholder: "Familia Gómez · Martina",
        wide: true,
      },
      {
        key: "text",
        label: "Historia",
        type: "textarea",
        placeholder: "El relato de la familia…",
        wide: true,
      },
      {
        key: "photo",
        label: "Foto",
        type: "image",
        shape: "square",
        optional: true,
        wide: true,
        help: "Hace falta autorización de uso de imagen de la familia.",
      },
    ],
  },

  logos: {
    title: "Logos",
    description: "Organizaciones que colaboran y empresas que acompañan a PIEL.",
    publicPath: "/quienes-somos/nosotros",
    noun: { one: "logo", many: "logos" },
    addLabel: "Agregar logo",
    addTo: "end",
    titleKey: "name",
    summaryKeys: ["scope"],
    imageKey: "image",
    filterKey: "scope",
    fields: [
      { key: "name", label: "Nombre", type: "text", placeholder: "Nombre de la organización" },
      {
        key: "scope",
        label: "Dónde se muestra",
        type: "select",
        options: [
          { value: "colaboradores", label: "Colaboran con nosotros" },
          { value: "empresas", label: "Empresas que nos acompañan" },
        ],
      },
      {
        key: "href",
        label: "Sitio web",
        type: "url",
        optional: true,
        placeholder: "https://…",
        wide: true,
      },
      {
        key: "image",
        label: "Logo",
        type: "image",
        shape: "logo",
        optional: true,
        wide: true,
        help: "Mejor PNG con fondo transparente. Sin logo, se muestra el nombre.",
      },
    ],
  },

  premios: {
    title: "Premios",
    description:
      "Los reconocimientos, en el orden de esta lista. Los premios científicos no se editan desde acá.",
    publicPath: "/quienes-somos/premios",
    noun: { one: "premio", many: "premios" },
    addLabel: "Agregar premio",
    addTo: "start",
    titleKey: "year",
    summaryKeys: ["text"],
    fields: [
      { key: "year", label: "Año", type: "text", placeholder: "2024 · 2002 – actualidad" },
      {
        key: "text",
        label: "Descripción",
        type: "textarea",
        wide: true,
        help: "Lo que va entre **dos asteriscos** se muestra en negrita.",
      },
    ],
  },

  "obras-sociales": {
    title: "Obras sociales",
    description: "Las coberturas con las que PIEL trabaja actualmente.",
    publicPath: "/como-acceder/obras-sociales",
    noun: { one: "cobertura", many: "coberturas" },
    addLabel: "Agregar cobertura",
    addTo: "end",
    titleKey: "name",
    imageKey: "logo",
    fields: [
      { key: "name", label: "Nombre", type: "text", placeholder: "OSDE, OMINT…", wide: true },
      {
        key: "logo",
        label: "Logo",
        type: "image",
        shape: "logo",
        optional: true,
        wide: true,
        help: "Mejor PNG con fondo transparente. Sin logo, se muestra el nombre.",
      },
    ],
  },
};
