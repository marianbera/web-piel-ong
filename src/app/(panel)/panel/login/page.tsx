import type { Metadata } from "next";
import Image from "next/image";
import BlobShape from "@/components/brand/BlobShape";
import WarpGrid from "@/components/brand/WarpGrid";
import LoginForm from "@/components/panel/LoginForm";

export const metadata: Metadata = {
  title: "Ingresar al panel",
  robots: { index: false, follow: false },
};

export default function PanelLoginPage() {
  return (
    <div className="bg-piel-gradient-navy relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <WarpGrid amplitude={6} color="white" opacity={0.08} fade="center" />
      <BlobShape
        variant="cross"
        color="white"
        opacity={0.07}
        float="slow"
        className="absolute -left-16 -top-16 h-72 w-72"
      />
      <BlobShape
        variant="blob"
        color="blueSoft"
        opacity={0.16}
        float="slower"
        className="absolute -bottom-24 -right-20 h-96 w-96"
      />

      <div className="relative w-full max-w-md rounded-[2rem] bg-white p-8 shadow-2xl sm:rounded-[2.5rem] sm:p-10">
        <Image
          src="/brand/logo-piel.png"
          alt="Asociación PIEL"
          width={96}
          height={96}
          priority
          className="mx-auto h-24 w-24"
        />
        <div className="mt-5 text-center">
          <h1 className="text-3xl font-bold text-piel-navy">Panel de contenido</h1>
          <p className="mt-2 text-sm text-piel-text/70">
            Ingresá para actualizar el sitio de PIEL.
          </p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
