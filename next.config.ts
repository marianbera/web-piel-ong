import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Azure App Service: `next build` deja en `.next/standalone` un servidor con
   * solo las dependencias que usa. El workflow de despliegue le copia `public/`
   * y `.next/static/` y lo arranca con `node server.js` (ver HANDOFF.md).
   */
  output: "standalone",

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
      {
        protocol: "https",
        hostname: "fastly.picsum.photos",
      },
      {
        // Miniaturas de los videos de YouTube en Prensa.
        protocol: "https",
        hostname: "i.ytimg.com",
        pathname: "/vi/**",
      },
      {
        // Imágenes subidas desde el panel a Azure Blob Storage.
        protocol: "https",
        hostname: "**.blob.core.windows.net",
      },
      // Azurite, el emulador de Azure Blob, para probar el panel en desarrollo.
      ...(process.env.NODE_ENV === "development"
        ? [{ protocol: "http" as const, hostname: "127.0.0.1", port: "10000" }]
        : []),
    ],
  },

  /**
   * Redirecciones permanentes de las páginas que se unificaron (observaciones
   * PIEL 2026). Sin esto, cualquier link viejo —de Google, de un mail, de una
   * publicación en redes— caería en un 404.
   */
  async redirects() {
    return [
      { source: "/pacientes/que-es-fisura", destination: "/labio-leporino", permanent: true },
      // Cuidados y alimentación pasó a la raíz, igual que /labio-leporino.
      { source: "/pacientes/cuidados", destination: "/cuidados-y-alimentacion", permanent: true },
      { source: "/pacientes/alimentacion", destination: "/cuidados-y-alimentacion", permanent: true },
      {
        source: "/pacientes/cuidados-y-alimentacion",
        destination: "/cuidados-y-alimentacion",
        permanent: true,
      },
      // Con tilde, como figura en el documento de observaciones.
      {
        source: "/cuidados-y-alimentaci%C3%B3n",
        destination: "/cuidados-y-alimentacion",
        permanent: true,
      },
      // "Guías y materiales" se eliminó: lo más cercano son las preguntas frecuentes.
      { source: "/pacientes/guias", destination: "/pacientes/faq", permanent: true },
    ];
  },
};

export default nextConfig;
