"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import BlobShape from "@/components/brand/BlobShape";
import WarpGrid from "@/components/brand/WarpGrid";
import SectionIcon from "@/components/panel/SectionIcon";
import { confirmLeave } from "@/components/panel/unsaved";
import { CloseIcon, ExternalIcon, LogoutIcon, MenuIcon } from "@/components/ui/icons";
import { PANEL_GROUPS, type PanelSection } from "@/lib/admin/sections";

const HOME: PanelSection = { href: "/panel", title: "Inicio", description: "", icon: "home" };

/**
 * Armazón del panel: barra lateral fija en computadora y menú desplegable en celular.
 * En el login todavía no hay sesión, así que va la página sola.
 */
export default function PanelShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Al cambiar de sección se cierra el menú del celular.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (pathname === "/panel/login") {
    return (
      <main>
        <div className="no-justify">{children}</div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-piel-offwhite">
      {/* Celular: barra superior */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-piel-navy/10 bg-white/95 px-4 py-2.5 backdrop-blur lg:hidden">
        <Link href="/panel" className="flex items-center gap-2.5">
          <Image src="/brand/logo-piel.png" alt="" width={40} height={40} className="h-10 w-10" />
          <span className="font-semibold text-piel-navy">Panel</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="menu-panel"
          className="flex h-11 w-11 items-center justify-center rounded-full text-piel-navy transition hover:bg-piel-blue-soft/25"
          aria-label="Abrir el menú"
        >
          <MenuIcon aria-hidden className="h-6 w-6" />
        </button>
      </header>

      {open && (
        <div
          aria-hidden
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-piel-navy/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        id="menu-panel"
        className={`bg-piel-gradient-navy fixed inset-y-0 left-0 z-50 w-72 flex-col overflow-hidden text-white lg:flex ${
          open ? "flex" : "hidden"
        }`}
      >
        <WarpGrid amplitude={5} color="white" opacity={0.07} fade="top" />
        <BlobShape
          variant="cross"
          color="white"
          opacity={0.06}
          float="slower"
          className="absolute -bottom-12 -right-14 h-56 w-56"
        />
        <Sidebar pathname={pathname} onClose={() => setOpen(false)} />
      </aside>

      <div className="lg:pl-72">
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8 lg:py-12">
          {/* El justificado del sitio apunta a `main p`: el panel no lo usa. */}
          <div className="no-justify">{children}</div>
        </main>
      </div>
    </div>
  );
}

function Sidebar({ pathname, onClose }: { pathname: string; onClose: () => void }) {
  const router = useRouter();

  const logout = async () => {
    if (!confirmLeave()) return;
    await fetch("/api/panel/logout", { method: "POST" });
    router.replace("/panel/login");
    router.refresh();
  };

  const footerItem =
    "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/10 hover:text-white";

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white shadow-lg">
          <Image
            src="/brand/logo-piel.png"
            alt="Asociación PIEL"
            width={48}
            height={48}
            priority
            className="h-12 w-12"
          />
        </span>
        <span className="flex-1 leading-tight">
          <span className="block font-heading text-lg font-bold">Panel</span>
          <span className="block text-xs text-white/65">Asociación PIEL</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 lg:hidden"
          aria-label="Cerrar el menú"
        >
          <CloseIcon aria-hidden className="h-5 w-5" />
        </button>
      </div>

      <nav
        aria-label="Secciones del panel"
        className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 pb-4"
      >
        <NavItem section={HOME} active={pathname === HOME.href} />
        {PANEL_GROUPS.map((group) => (
          <div key={group.title} className="mt-5">
            <p className="px-3 pb-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-white/50">
              {group.title}
            </p>
            <div className="grid gap-0.5">
              {group.sections.map((section) => (
                <NavItem
                  key={section.href}
                  section={section}
                  active={pathname.startsWith(section.href)}
                />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/15 p-3">
        <a href="/" target="_blank" rel="noopener" className={footerItem}>
          <ExternalIcon aria-hidden className="h-5 w-5" />
          Ver el sitio
        </a>
        <button type="button" onClick={() => void logout()} className={footerItem}>
          <LogoutIcon aria-hidden className="h-5 w-5" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}

function NavItem({ section, active }: { section: PanelSection; active: boolean }) {
  return (
    <Link
      href={section.href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition ${
        active
          ? "bg-white font-semibold text-piel-navy shadow-lg"
          : "font-medium text-white/80 hover:bg-white/10 hover:text-white"
      }`}
    >
      <SectionIcon
        icon={section.icon}
        className={`h-5 w-5 shrink-0 ${active ? "text-piel-burgundy" : ""}`}
      />
      {section.title}
    </Link>
  );
}
