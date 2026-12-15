import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Azure App Service: `next build` deja en `.next/standalone` un servidor con
   * solo las dependencias que usa. El workflow de despliegue le copia `public/`
   * y `.next/static/` y lo arranca con `node server.js` (ver HANDOFF.md).
   */
  output: "standalone",

  images: {
    /**
     * Cuánto guarda el servidor cada foto ya optimizada. Por defecto, para las de
     * `public/`, son 60 segundos: el App Service (B1, un solo núcleo) las vuelve a
     * comprimir a cada rato. Una foto reemplazada en `public/` llega con un
     * despliegue, que arranca con la caché vacía; las del panel tienen nombre nuevo.
     */
    minimumCacheTTL: 60 * 60 * 24 * 30,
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
      /**
       * El sitio anterior vivía en /web: Google lo sigue mostrando y las campañas de
       * Meta apuntan ahí. Todo lo que cuelgue de /web va a la home. Los parámetros
       * (fbclid, utm_*) pasan solos, así que el píxel y la atribución no se pierden.
       */
      { source: "/web", destination: "/", permanent: true },
      { source: "/web/:path*", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
