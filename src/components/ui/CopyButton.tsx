"use client";

import { useEffect, useState } from "react";

/** Copia un dato (alias, CBU) para pegarlo en la app del banco sin errores de tipeo. */
export default function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      aria-label={`Copiar ${label}`}
      onClick={() => void navigator.clipboard.writeText(value).then(() => setCopied(true), () => {})}
      className="rounded-full bg-piel-blue-soft/30 px-3 py-1 text-xs font-semibold text-piel-navy transition hover:bg-piel-blue-soft/50"
    >
      <span aria-live="polite">{copied ? "Copiado" : "Copiar"}</span>
    </button>
  );
}
