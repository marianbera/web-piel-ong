import type { ReactNode } from "react";
import { AlertIcon } from "@/components/ui/icons";

/** Aviso dentro del panel. */
export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-piel-navy/5 sm:p-6">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-piel-burgundy/10 text-piel-burgundy">
        <AlertIcon aria-hidden className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <h2 className="font-semibold text-piel-navy">{title}</h2>
        <div className="mt-1 text-sm text-piel-text/75">{children}</div>
      </div>
    </div>
  );
}
