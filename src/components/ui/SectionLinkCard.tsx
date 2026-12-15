import Link from "next/link";
import type { SectionLink } from "@/types/common";

/**
 * Tarjeta de acceso a una subsección (páginas hub). Para que no quede plana:
 * franja de acento de marca arriba (se alarga al pasar el mouse), un halo
 * suave en la esquina, la inicial del título como marca de agua y la flecha
 * de "Ver más" dentro de un círculo que se rellena en hover.
 */
export default function SectionLinkCard({ title, description, href }: SectionLink) {
  return (
    <Link
      href={href}
      className="group relative isolate flex h-full flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-white via-white to-piel-offwhite p-7 shadow-[0_1px_2px_rgb(30_26_71/0.05),0_10px_30px_-16px_rgb(30_26_71/0.25)] ring-1 ring-piel-navy/8 transition duration-300 hover:-translate-y-1 hover:shadow-[0_2px_4px_rgb(30_26_71/0.06),0_24px_48px_-20px_rgb(30_26_71/0.35)] hover:ring-piel-blue/25"
    >
      {/* Franja de acento */}
      <span
        aria-hidden
        className="accent-bar-h absolute left-7 top-0 h-1 w-12 rounded-b-full transition-all duration-500 group-hover:w-[calc(100%-3.5rem)]"
      />
      {/* Halo de esquina */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-16 -top-16 -z-10 h-44 w-44 rounded-full bg-piel-blue-soft/25 blur-2xl transition duration-500 group-hover:scale-125 group-hover:bg-piel-blue-soft/40"
      />
      {/* Inicial como marca de agua */}
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-6 right-4 -z-10 select-none font-[family-name:var(--font-heading)] text-[8rem] font-bold leading-none text-piel-navy/[0.04] transition duration-500 group-hover:text-piel-navy/[0.07]"
      >
        {title.charAt(0)}
      </span>

      <h3 className="text-xl font-semibold text-piel-navy">{title}</h3>
      <p className="mt-2 flex-1 text-sm text-piel-text/70">{description}</p>
      <span className="mt-6 inline-flex items-center gap-3 text-sm font-semibold text-piel-burgundy">
        Ver más
        <span
          aria-hidden
          className="flex h-8 w-8 items-center justify-center rounded-full bg-piel-burgundy/10 transition duration-300 group-hover:translate-x-1 group-hover:bg-piel-burgundy group-hover:text-white"
        >
          →
        </span>
      </span>
    </Link>
  );
}
