"use client";

import { Notice } from "@/components/panel/Notice";
import { primaryButton } from "@/components/panel/fields";

/**
 * No se pudo leer el contenido guardado. Es a propósito que no se muestre el editor:
 * abriría con el contenido viejo y, al guardar, pisaría lo que PIEL cargó.
 */
export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid gap-5">
      <h1 className="text-3xl font-bold text-piel-navy sm:text-4xl">No pudimos abrir esta sección</h1>
      <Notice title="Hubo un problema al leer el contenido guardado">
        No se perdió nada y el sitio sigue funcionando. Probá de nuevo en un momento; si sigue
        igual, avisale al equipo de desarrollo.
      </Notice>
      <div>
        <button type="button" onClick={reset} className={primaryButton}>
          Probar de nuevo
        </button>
      </div>
    </div>
  );
}
