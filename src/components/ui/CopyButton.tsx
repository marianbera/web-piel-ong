"use client";

import { useState } from "react";

/** Copia un valor al portapapeles (CBU, alias) y confirma con un "Copiado". */
export default function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Sin permiso de portapapeles: el valor sigue a la vista para copiarlo a mano.
    }
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={copied ? `${label} copiado` : `Copiar ${label}`}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        copied ? "bg-emerald-500 text-white" : "bg-white/15 text-white hover:bg-white hover:text-piel-navy"
      }`}
    >
      {copied ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <rect x="9" y="9" width="11" height="11" rx="2" />
          <path strokeLinecap="round" d="M5 15V5a1 1 0 011-1h10" />
        </svg>
      )}
      <span>{copied ? "Copiado" : "Copiar"}</span>
    </button>
  );
}
