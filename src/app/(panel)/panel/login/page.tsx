import type { Metadata } from "next";
import Image from "next/image";
import LoginForm from "@/components/panel/LoginForm";

export const metadata: Metadata = {
  title: "Ingresar al panel",
  robots: { index: false, follow: false },
};

export default function PanelLoginPage() {
  return (
    // En escritorio el <main> deja lugar a la barra lateral (lg:pl-72), que en el
    // login no está: el margen negativo recentra la tarjeta en la pantalla.
    <div className="flex min-h-[85vh] items-center justify-center lg:-ml-64">
      <div className="glass-strong relative w-full max-w-sm overflow-hidden rounded-[2rem] p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-piel-blue-soft/40 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-[#c2477a]/15 blur-2xl" />
        <div className="relative">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-[0_10px_24px_-10px_rgb(30_26_71/0.4)]">
            <Image src="/brand/logo-piel.png" alt="" width={40} height={40} className="h-10 w-10" />
          </span>
          <h1 className="mt-6 text-2xl font-bold text-piel-navy">Panel de administración</h1>
          <p className="mt-1 text-sm text-piel-text/65">Asociación PIEL</p>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
