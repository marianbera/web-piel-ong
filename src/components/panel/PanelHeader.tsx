import type { ReactNode } from "react";

/** Encabezado de cada sección del panel: epígrafe, título, bajada y acciones. */
export default function PanelHeader({
  eyebrow,
  title,
  description,
  publicHref,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  /** Página pública donde se ve lo que se edita acá. */
  publicHref?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-piel-burgundy">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-bold text-piel-navy sm:text-4xl">{title}</h1>
        {description && (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-piel-text/70 sm:text-base">
            {description}
          </p>
        )}
      </div>
      {(publicHref || actions) && (
        <div className="flex flex-wrap items-center gap-2">
          {publicHref && (
            <a
              href={publicHref}
              target="_blank"
              rel="noreferrer"
              className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-piel-navy transition hover:-translate-y-px hover:bg-white/90"
            >
              Ver en el sitio
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5h5v5M19 5l-8 8M10 5H6a1 1 0 00-1 1v12a1 1 0 001 1h12a1 1 0 001-1v-4" />
              </svg>
            </a>
          )}
          {actions}
        </div>
      )}
    </header>
  );
}
