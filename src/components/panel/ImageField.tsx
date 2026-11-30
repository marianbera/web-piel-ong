"use client";

import Image from "next/image";
import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { FieldNote } from "@/components/panel/fields";
import { prepareImage } from "@/components/panel/prepareImage";
import { ImageIcon, UploadIcon } from "@/components/ui/icons";
import type { ImageShape } from "@/lib/admin/schemas";
import { isAllowedImage } from "@/lib/admin/validate";

const FRAME: Record<ImageShape, string> = {
  circle: "aspect-square w-28 rounded-full",
  square: "aspect-square w-32 rounded-2xl",
  wide: "aspect-video w-full sm:w-64 rounded-2xl",
  logo: "aspect-[16/9] w-full sm:w-48 rounded-2xl p-3",
};

interface ImageFieldProps {
  value?: string;
  onChange: (src: string | undefined) => void;
  label: string;
  help?: string;
  error?: string;
  optional?: boolean;
  /** Recorte de la vista previa: el mismo que usa el sitio. */
  shape?: ImageShape;
  /** Reemplaza la vista previa (p. ej. el selector de encuadre de la portada). */
  preview?: ReactNode;
}

/**
 * Imagen con vista previa: se arrastra o se elige, se prepara en el navegador (tamaño
 * y metadatos, ver `prepareImage`) y se sube en el momento.
 */
export default function ImageField({
  value,
  onChange,
  label,
  help,
  error: fieldError,
  optional,
  shape = "square",
  preview,
}: ImageFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", await prepareImage(file));
      const response = await fetch("/api/panel/upload", { method: "POST", body });
      const json = await response.json().catch(() => ({}));
      if (response.status === 401) {
        throw new Error("Se venció la sesión. Entrá de nuevo en otra pestaña y volvé a subir la foto.");
      }
      if (!response.ok) throw new Error(json.error ?? "No se pudo subir la imagen.");
      onChange(json.src);
    } catch (caught) {
      setError(
        caught instanceof TypeError
          ? "No hay conexión. Probá de nuevo en un momento."
          : caught instanceof Error
            ? caught.message
            : "No se pudo subir la imagen."
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file && !uploading) void upload(file);
  };

  const message = error ?? fieldError;
  const usable = value && isAllowedImage(value);

  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-piel-navy">
        {label}
        {optional && <span className="ml-1.5 font-normal text-piel-text/50">opcional</span>}
      </span>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`rounded-3xl border-2 border-dashed p-4 transition ${
          dragging
            ? "border-piel-blue bg-piel-blue-soft/20"
            : message
              ? "border-piel-burgundy/50 bg-piel-burgundy/5"
              : "border-piel-navy/15 bg-piel-offwhite/60"
        }`}
      >
        {usable && preview && <div className="mb-4">{preview}</div>}

        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          {!(usable && preview) && (
            <div
              className={`relative shrink-0 overflow-hidden ring-1 ring-piel-navy/10 ${FRAME[shape]} ${
                usable ? "bg-white" : "bg-piel-blue-soft/20"
              }`}
            >
              {usable ? (
                <Image
                  src={value}
                  alt=""
                  fill
                  sizes="256px"
                  className={shape === "logo" ? "object-contain p-3" : "object-cover object-top"}
                />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center">
                  <ImageIcon aria-hidden className="h-8 w-8 text-piel-navy/30" />
                </span>
              )}
            </div>
          )}

          <div className="flex min-w-0 flex-col items-start gap-2">
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept="image/*"
              disabled={uploading}
              className="peer sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(file);
              }}
            />
            <label
              htmlFor={inputId}
              className={`inline-flex items-center gap-2 rounded-full border-2 border-piel-navy px-5 py-2 text-sm font-semibold text-piel-navy transition peer-focus-visible:ring-2 peer-focus-visible:ring-piel-navy/40 ${
                uploading ? "opacity-50" : "cursor-pointer hover:bg-piel-navy hover:text-white"
              }`}
            >
              <UploadIcon aria-hidden className="h-4 w-4" />
              {uploading ? "Subiendo…" : value ? "Cambiar imagen" : "Elegir imagen"}
            </label>
            <span className="text-xs text-piel-text/55">o arrastrala hasta acá</span>
            {value && !uploading && (
              <button
                type="button"
                onClick={() => onChange(undefined)}
                className="text-xs font-semibold text-piel-burgundy hover:underline"
              >
                Quitar imagen
              </button>
            )}
          </div>
        </div>
      </div>

      <div role={error ? "alert" : undefined}>
        <FieldNote help={help} error={message} />
      </div>
    </div>
  );
}
