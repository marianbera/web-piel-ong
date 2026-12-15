"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import SearchDialog from "@/components/layout/SearchDialog";
import { HeartIcon, SearchIcon } from "@/components/ui/icons";
import { mainNav } from "@/lib/content/navigation";
import type { SearchEntry } from "@/lib/search/searchIndex";

export default function Navbar({ searchIndex }: { searchIndex: SearchEntry[] }) {
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Atajos de teclado: Ctrl/⌘+K y "/" abren el buscador desde cualquier parte
  // del sitio, salvo que ya se esté escribiendo en un campo.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openMenu = (href: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenSection(href);
  };

  // Cierre con un pequeño delay de gracia: evita que el desplegable se cierre
  // mientras el mouse cruza hacia él.
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenSection(null), 150);
  };

  const closeNow = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenSection(null);
  };

  return (
    <header className="sticky top-0 z-50">
      {/* Vidrio esmerilado: el contenido se ve desenfocado al pasar por debajo.
          Va en una capa aparte y no en el <header>: un backdrop-filter en el padre
          impediría que los desplegables (que viven adentro) desenfoquen la página. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 border-b border-white/60 bg-white/70 shadow-[0_1px_0_rgb(30_26_71/0.06),0_10px_30px_-18px_rgb(30_26_71/0.25)] backdrop-blur-2xl backdrop-saturate-[1.8] supports-[not(backdrop-filter:blur(1px))]:bg-white"
      />
      {/* En mobile es una grilla de tres columnas (Donar · logo · buscador y menú):
          las dos laterales miden lo mismo, así el logo queda centrado de verdad.
          Desde lg vuelve a ser la fila de siempre. */}
      <nav className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 py-3 sm:px-6 lg:flex lg:justify-between lg:px-8">
        {/* Mobile: Donar a la izquierda */}
        <Link
          href="/se-parte/donar"
          onClick={() => setMobileOpen(false)}
          className="inline-flex items-center gap-1.5 justify-self-start rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 lg:hidden"
        >
          <HeartIcon aria-hidden className="h-4 w-4" />
          Donar
        </Link>

        <Link href="/" className="flex items-center gap-2 justify-self-center">
          <Image
            src="/brand/logo-piel.png"
            alt="Asociación PIEL"
            width={48}
            height={48}
            priority
            className="h-12 w-12"
          />
        </Link>

        {/* Desktop nav */}
        <ul className="hidden items-center gap-1 lg:flex">
          {mainNav.map((section) => (
            <li
              key={section.href}
              className="relative"
              onMouseEnter={() => openMenu(section.href)}
              onMouseLeave={scheduleClose}
            >
              <Link
                href={section.href}
                className={`block rounded-full px-3 py-2 text-sm font-medium transition ${
                  openSection === section.href
                    ? "bg-white/70 text-piel-navy shadow-[inset_0_1px_0_rgb(255_255_255),0_2px_8px_-4px_rgb(30_26_71/0.25)]"
                    : "text-piel-text hover:text-piel-navy"
                }`}
                onFocus={() => openMenu(section.href)}
              >
                {section.label}
              </Link>
              {openSection === section.href && (
                // pt-2 = puente invisible entre el link y la tarjeta, para que el
                // hover sea continuo y el menú no se cierre al pasar el mouse.
                <div className="absolute left-0 top-full w-72 pt-2">
                  <div className="glass-strong rounded-2xl p-2">
                    <ul className="flex flex-col gap-1">
                      {section.links.map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            className="block rounded-xl px-3 py-2 transition hover:bg-white/80 hover:shadow-[inset_0_1px_0_rgb(255_255_255),0_4px_12px_-6px_rgb(30_26_71/0.25)]"
                            onClick={closeNow}
                          >
                            <span className="block text-sm font-medium text-piel-text">
                              {link.label}
                            </span>
                            {link.description && (
                              <span className="block text-xs text-piel-text/70">
                                {link.description}
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>

        {/* Desktop CTAs */}
        <div className="hidden items-center gap-3 lg:flex">
          {/* La barra de nav ya va justa de ancho en lg, así que el buscador entra
              como campo compacto que abre el panel completo. */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="glass group flex items-center gap-2 rounded-full py-2 pl-3 pr-2 text-sm text-piel-text/60 transition hover:bg-white/85 hover:text-piel-navy"
            aria-label="Buscar en el sitio"
          >
            <SearchIcon className="h-4 w-4" />
            <span className="hidden xl:inline">Buscar</span>
            <kbd className="hidden rounded border border-piel-navy/10 bg-white/70 px-1.5 py-0.5 font-sans text-[0.65rem] font-semibold text-piel-text/50 xl:inline">
              /
            </kbd>
          </button>
          <Link
            href="/como-acceder/consultas"
            className="rounded-full border-2 border-piel-navy px-4 py-2 text-sm font-semibold text-piel-navy hover:bg-piel-navy hover:text-white transition"
          >
            Solicitar consulta
          </Link>
          <Link
            href="/se-parte/donar"
            className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 transition"
          >
            <HeartIcon aria-hidden className="h-4 w-4" />
            Donar
          </Link>
        </div>

        {/* Mobile: buscador + toggle de menú */}
        <div className="flex items-center gap-1 justify-self-end lg:hidden">
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md p-2 text-piel-navy"
            aria-label="Buscar en el sitio"
            onClick={() => {
              setMobileOpen(false);
              setSearchOpen(true);
            }}
          >
            <SearchIcon className="h-6 w-6" />
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md p-2 text-piel-navy"
            aria-label="Abrir menú"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              {mobileOpen ? (
                <path strokeWidth="2" strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeWidth="2" strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="glass-strong mx-3 mb-3 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-3xl px-4 pb-4 lg:hidden">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setSearchOpen(true);
            }}
            className="mt-3 flex w-full items-center gap-2 rounded-full border border-white/80 bg-white/60 px-4 py-2.5 text-sm text-piel-text/60"
          >
            <SearchIcon className="h-4 w-4" />
            Buscar en el sitio
          </button>
          <ul className="flex flex-col gap-1 pt-2">
            {mainNav.map((section) => (
              <li key={section.href} className="border-b border-piel-navy/[0.07] py-2 last:border-0">
                <Link
                  href={section.href}
                  className="block py-1 text-sm font-semibold text-piel-navy"
                  onClick={() => setMobileOpen(false)}
                >
                  {section.label}
                </Link>
                <ul className="flex flex-col gap-1 pl-3">
                  {section.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="block py-1 text-sm text-piel-text"
                        onClick={() => setMobileOpen(false)}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-2">
            <Link
              href="/como-acceder/consultas"
              className="rounded-full border-2 border-piel-navy px-4 py-2 text-center text-sm font-semibold text-piel-navy"
              onClick={() => setMobileOpen(false)}
            >
              Solicitar consulta
            </Link>
            <Link
              href="/se-parte/donar"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-white"
              onClick={() => setMobileOpen(false)}
            >
              <HeartIcon aria-hidden className="h-4 w-4" />
              Donar
            </Link>
          </div>
        </div>
      )}

      <SearchDialog
        index={searchIndex}
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
      />
    </header>
  );
}
