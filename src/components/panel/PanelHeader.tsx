import type { ReactNode } from "react";
import { Notice } from "@/components/panel/Notice";
import SectionIcon from "@/components/panel/SectionIcon";
import { ExternalIcon } from "@/components/ui/icons";
import type { PanelSection } from "@/lib/admin/sections";
import { isStoreConfigured } from "@/lib/admin/store";

/** Encabezado de una sección del panel: qué es, para qué sirve y dónde se ve. */
export default function PanelHeader({
  section,
  actions,
}: {
  section: PanelSection;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="flex min-w-0 items-start gap-4">
        <span className="bg-piel-gradient-navy hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg sm:flex">
          <SectionIcon icon={section.icon} className="h-7 w-7" />
        </span>
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-piel-navy sm:text-4xl">{section.title}</h1>
          <p className="mt-2 max-w-xl text-piel-text/75">{section.description}</p>
        </div>
      </div>
      {actions}
      {section.publicPath && (
        <a
          href={section.publicPath}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-piel-navy shadow-sm ring-1 ring-piel-navy/10 transition hover:shadow-md"
        >
          Ver en el sitio
          <ExternalIcon aria-hidden className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}

/** Avisa antes de editar, y no al guardar, que falta conectar el almacenamiento. */
export function StorageNotice() {
  if (isStoreConfigured()) return null;
  return (
    <div className="mb-6">
      <Notice title="Todavía no se pueden guardar cambios">
        Podés recorrer el panel, pero falta que el equipo de desarrollo conecte el almacenamiento (
        <code>AZURE_STORAGE_CONNECTION_STRING</code>, ver <code>HANDOFF.md</code>).
      </Notice>
    </div>
  );
}
