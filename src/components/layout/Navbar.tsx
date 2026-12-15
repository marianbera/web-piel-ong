"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const pathname = usePathname();
  const currentSection = mainNav.find(
    (section) => pathname === section.href || pathname.startsWith(`${section.href}/`) ||
      section.links.some((link) => link.href === pathname)
  )?.href ?? null;
  // Sección desplegada en el menú mobile. Al abrirlo arranca en la de la página actual.
  const [mobileSection, setMobileSection] = useState<string | null>(null);

  const toggleMobile = () => {
    setMobileSection(currentSection);
    setMobileOpen((v) => !v);
  };

  // Con el menú mobile abierto, la página de atrás no scrollea (si no, el dedo
  // mueve la página y no el menú) y Escape lo cierra.
  useEffect(() => {
    if (!mobileOpen) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  // Si se pasa a escritorio con el menú abierto, se cierra solo.
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const onChange = () => media.matches && setMobileOpen(false);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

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
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-piel-navy transition active:bg-piel-navy/5"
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
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition ${
              mobileOpen ? "bg-piel-navy text-white" : "text-piel-navy active:bg-piel-navy/5"
            }`}
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileOpen}
            aria-controls="menu-mobile"
            onClick={toggleMobile}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden>
              {mobileOpen ? (
                <path strokeWidth="2" strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeWidth="2" strokeLinecap="round" d="M4 7h16M4 12h16M4 17h10" />
              )}
            </svg>
          </button>
        </div>
      </nav>

      {/* Mobile nav: una hoja fija debajo de la barra, con scroll propio. Antes vivía
          dentro del header y en pantallas chicas quedaba cortada: no se llegaba a las
          últimas secciones. Los botones de Donar y Consulta quedan fijos al pie. */}
      {mobileOpen && (
        <div className="fixed inset-x-0 bottom-0 top-[4.5rem] z-50 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            tabIndex={-1}
            onClick={() => setMobileOpen(false)}
            className="animate-piel-fade absolute inset-0 bg-piel-navy/25 backdrop-blur-[2px]"
          />
          <div
            id="menu-mobile"
            className="animate-piel-sheet glass-strong relative !bg-white/95 mx-3 mt-2 flex max-h-[calc(100%-0.75rem-env(safe-area-inset-bottom))] flex-col overflow-hidden rounded-[1.75rem]"
          >
            <nav aria-label="Menú principal" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setSearchOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-2xl border border-white/80 bg-white/70 px-4 py-3 text-sm text-piel-text/60 shadow-[inset_0_1px_0_rgb(255_255_255)]"
              >
                <SearchIcon className="h-4 w-4" />
                Buscar en el sitio
              </button>

              <ul className="mt-2 flex flex-col">
                {mainNav.map((section) => {
                  const expanded = mobileSection === section.href;
                  const isCurrent = currentSection === section.href;
                  const panelId = `menu-${section.href.slice(1)}`;
                  return (
                    <li key={section.href} className="border-b border-piel-navy/[0.07] last:border-0">
                      <button
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={panelId}
                        onClick={() => setMobileSection(expanded ? null : section.href)}
                        className="flex w-full items-center justify-between gap-3 px-2 py-3.5 text-left"
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            aria-hidden
                            className={`h-1.5 w-1.5 shrink-0 rounded-full transition ${
                              isCurrent ? "bg-piel-burgundy" : "bg-piel-navy/15"
                            }`}
                          />
                          <span className="text-[0.95rem] font-semibold leading-snug text-piel-navy">
                            {section.label}
                          </span>
                        </span>
                        <span
                          aria-hidden
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition duration-300 ${
                            expanded ? "rotate-180 bg-piel-navy text-white" : "bg-piel-navy/[0.06] text-piel-navy"
                          }`}
                        >
                          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
                          </svg>
                        </span>
                      </button>

                      {/* Acordeón con altura animada (grid 0fr → 1fr). */}
                      <div
                        id={panelId}
                        className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                        }`}
                      >
                        <div className="overflow-hidden" inert={!expanded}>
                          <ul className="flex flex-col gap-1 pb-3">
                            {section.links.map((link) => {
                              const active = pathname === link.href;
                              return (
                                <li key={link.href}>
                                  <Link
                                    href={link.href}
                                    aria-current={active ? "page" : undefined}
                                    onClick={() => setMobileOpen(false)}
                                    className={`block rounded-2xl px-4 py-2.5 transition ${
                                      active
                                        ? "bg-piel-navy text-white"
                                        : "bg-piel-offwhite text-piel-text active:bg-piel-cream/60"
                                    }`}
                                  >
                                    <span className="block text-sm font-medium">{link.label}</span>
                                    {link.description && (
                                      <span className={`block text-xs ${active ? "text-white/70" : "text-piel-text/60"}`}>
                                        {link.description}
                                      </span>
                                    )}
                                  </Link>
                                </li>
                              );
                            })}
                            <li>
                              <Link
                                href={section.href}
                                onClick={() => setMobileOpen(false)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-piel-burgundy"
                              >
                                Ver toda la sección
                                <span aria-hidden>→</span>
                              </Link>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-piel-navy/[0.07] bg-white/60 p-3">
              <Link
                href="/contacto"
                className="flex items-center justify-center rounded-full border-2 border-piel-navy px-3 py-2.5 text-center text-sm font-semibold text-piel-navy"
                onClick={() => setMobileOpen(false)}
              >
                Contacto
              </Link>
              <Link
                href="/como-acceder/consultas"
                className="flex items-center justify-center rounded-full bg-piel-navy px-3 py-2.5 text-center text-sm font-semibold text-white shadow-[0_8px_20px_-10px_rgb(30_26_71/0.8)]"
                onClick={() => setMobileOpen(false)}
              >
                Solicitar consulta
              </Link>
            </div>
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
