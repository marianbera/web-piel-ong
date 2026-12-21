"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

/* Íconos de línea, 24×24, del mismo trazo que el resto del sitio. */
const ICONS: Record<string, ReactNode> = {
  donaciones: <path d="M12 20s-7-4.35-7-10a4 4 0 017-2.65A4 4 0 0119 10c0 5.65-7 10-7 10zM4 21h16" />,
  home: <path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1v-8z" />,
  equipo: <path d="M9 11a3 3 0 100-6 3 3 0 000 6zM3 20a6 6 0 0112 0M16 5.5a3 3 0 010 5.5M18 14a5 5 0 013 6" />,
  prensa: <path d="M5 4h11a1 1 0 011 1v14a1 1 0 001 1H6a2 2 0 01-2-2V5a1 1 0 011-1zM17 8h2a1 1 0 011 1v9a2 2 0 01-2 2M8 8h5M8 12h5M8 16h3" />,
  historias: <path d="M4 5h16v11H8l-4 4V5zM8 9h8M8 12h5" />,
  logos: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 16.5a3.5 3.5 0 107 0 3.5 3.5 0 00-7 0z" />,
  premios: <path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8M9 17h6" />,
  "obras-sociales": <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3zM12 9v6M9 12h6" />,
  donar: <path d="M3 9l9-5 9 5M5 9v8M9.5 9v8M14.5 9v8M19 9v8M3 20h18" />,
};

interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
}

const DONACIONES: NavItem = { href: "/panel/donaciones", label: "Donaciones", icon: "donaciones" };

/** Páginas del sitio que se editan desde el panel, en el orden del menú público. */
const EDICION: NavItem[] = [
  { href: "/panel/home", label: "Inicio", icon: "home" },
  { href: "/panel/equipo", label: "Equipo médico", icon: "equipo" },
  { href: "/panel/prensa", label: "Prensa", icon: "prensa" },
  { href: "/panel/historias", label: "Historias reales", icon: "historias" },
  { href: "/panel/logos", label: "Logos", icon: "logos" },
  { href: "/panel/premios", label: "Premios", icon: "premios" },
  { href: "/panel/obras-sociales", label: "Obras sociales", icon: "obras-sociales" },
  { href: "/panel/donar", label: "Donaciones", icon: "donar" },
];

function Icon({ name, className = "h-5 w-5" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {ICONS[name]}
    </svg>
  );
}

function NavLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm transition ${
        active
          ? "bg-white/95 font-semibold text-piel-navy shadow-[0_8px_24px_-10px_rgb(0_0_0/0.5),inset_0_1px_0_rgb(255_255_255)]"
          : "text-white/75 hover:bg-white/10 hover:text-white"
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
          active ? "bg-piel-navy text-white" : "bg-white/10 text-white/80 group-hover:bg-white/15"
        }`}
      >
        <Icon name={item.icon} className="h-[18px] w-[18px]" />
      </span>
      {item.label}
    </Link>
  );
}

/**
 * Barra lateral del panel: Donaciones arriba (es lo primero que se ve al entrar)
 * y, debajo de un divisor, las páginas del sitio que se pueden editar.
 * En pantallas chicas se colapsa en una barra superior con un cajón deslizable.
 */
export default function PanelSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // Con el cajón abierto la página de atrás no scrollea y Escape lo cierra.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // En el login todavía no hay sesión: no se muestra la navegación ni el logout.
  if (pathname === "/panel/login") return null;

  const logout = async () => {
    await fetch("/api/panel/logout", { method: "POST" });
    router.replace("/panel/login");
    router.refresh();
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const close = () => setOpen(false);

  const content = (
    <div className="flex h-full min-h-0 flex-col">
      <Link href="/panel/donaciones" className="flex items-center gap-3 px-2" onClick={close}>
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-[inset_0_1px_0_rgb(255_255_255),0_6px_16px_-6px_rgb(0_0_0/0.5)]">
          <Image src="/brand/logo-piel.png" alt="" width={32} height={32} className="h-8 w-8" />
        </span>
        <span className="leading-tight">
          <span className="block font-heading text-lg font-bold text-white">PIEL</span>
          <span className="block text-xs text-white/60">Panel de administración</span>
        </span>
      </Link>

      <nav className="scrollbar-navy -mr-2 mt-6 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2 lg:mt-8" aria-label="Secciones del panel">
        <NavLink item={DONACIONES} active={isActive(DONACIONES.href)} onNavigate={close} />

        <div className="mb-3 mt-7 flex items-center gap-3 px-2" role="separator" aria-label="Edición del sitio web">
          <span className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-white/45">
            Edición del sitio web
          </span>
          <span className="h-px flex-1 bg-gradient-to-r from-white/25 to-transparent" />
        </div>

        <ul className="grid gap-1">
          {EDICION.map((item) => (
            <li key={item.href}>
              <NavLink item={item} active={isActive(item.href)} onNavigate={close} />
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-4 grid shrink-0 gap-1 border-t border-white/10 pt-4 lg:mt-6 lg:gap-2 lg:pt-5">
        <Link
          href="/panel/configuracion"
          onClick={close}
          aria-current={isActive("/panel/configuracion") ? "page" : undefined}
          className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${
            isActive("/panel/configuracion")
              ? "bg-white/15 font-semibold text-white"
              : "text-white/70 hover:bg-white/10 hover:text-white"
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" />
          </svg>
          Configuración
        </Link>
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5h5v5M19 5l-8 8M10 5H6a1 1 0 00-1 1v12a1 1 0 001 1h12a1 1 0 001-1v-4" />
          </svg>
          Ver el sitio
        </a>
        <button
          type="button"
          onClick={() => void logout()}
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-white/70 transition hover:bg-white/10 hover:text-white"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 4h3a1 1 0 011 1v14a1 1 0 01-1 1h-3M10 16l-4-4 4-4M6 12h10" />
          </svg>
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Escritorio: barra fija, flotando sobre el fondo con un margen. */}
      <aside className="fixed inset-y-3 left-3 z-30 hidden w-64 lg:block">
        <div className="glass-dark h-full rounded-[1.75rem] bg-gradient-to-b from-piel-navy/80 to-piel-navy/60 p-4">
          {content}
        </div>
      </aside>

      {/* Mobile: barra superior de vidrio + cajón. */}
      <div className="sticky top-0 z-30 p-3 lg:hidden">
        <div className="glass flex items-center justify-between rounded-2xl px-4 py-2.5">
          <Link href="/panel/donaciones" className="flex items-center gap-2">
            <Image src="/brand/logo-piel.png" alt="" width={28} height={28} className="h-7 w-7" />
            <span className="font-heading font-bold text-piel-navy">Panel PIEL</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Abrir menú del panel"
            aria-expanded={open}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-piel-navy hover:bg-white/70"
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={close}
            className="animate-piel-fade absolute inset-0 bg-piel-navy/30 backdrop-blur-sm"
          />
          <aside
            aria-label="Menú del panel"
            className="animate-piel-drawer absolute bottom-3 left-3 top-3 w-[min(18rem,calc(100%-1.5rem))]"
          >
            <div className="glass-dark h-full rounded-[1.75rem] bg-gradient-to-b from-piel-navy/90 to-piel-navy/80 p-4">
              <button
                type="button"
                onClick={close}
                aria-label="Cerrar menú"
                className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                  <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              {content}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
