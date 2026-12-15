import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import PanelSidebar from "@/components/panel/PanelSidebar";
import "../globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Panel · Asociación PIEL",
  // El panel no se indexa ni se enlaza desde el sitio.
  robots: { index: false, follow: false },
};

/**
 * Layout raíz del panel de administración.
 *
 * Es un layout raíz aparte (grupo de rutas `(panel)`) y no un layout anidado:
 * si colgara del layout del sitio, el backoffice mostraría el navbar público, el
 * footer y el botón flotante de WhatsApp.
 *
 * La barra lateral es fija en escritorio (ocupa 16rem + margen): por eso el
 * contenido corre `lg:pl-72`. En el login la barra no se dibuja y el padding se
 * compensa centrando la tarjeta.
 */
export default function PanelRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${playfair.variable} antialiased`}>
      <body className="bg-panel-mesh min-h-screen text-piel-text">
        <PanelSidebar />
        {/* no-justify: el panel es una herramienta, no lleva el texto justificado del sitio. */}
        <main className="no-justify mx-auto w-full max-w-6xl px-4 pb-16 pt-4 sm:px-6 lg:pl-72 lg:pr-8 lg:pt-10 xl:max-w-[88rem]">
          {children}
        </main>
      </body>
    </html>
  );
}
