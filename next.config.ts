import type { NextConfig } from "next";

/**
 * Páginas del sitio anterior (sacadas del archivo de web.archive.org) y su
 * equivalente en el sitio nuevo. El sitio viejo tuvo dos versiones: Joomla, con
 * URLs como /web/index.php/es/historia, y WordPress, con /web/historia. Por eso
 * cada nombre se redirige bajo todos esos prefijos.
 */
const OLD_SITE_PAGES: Record<string, string> = {
  // Quiénes somos
  "quienes-somos": "/quienes-somos",
  "que-es-piel": "/quienes-somos/nosotros",
  "mision-y-vision": "/quienes-somos/nosotros",
  "who-we-are": "/quienes-somos",
  historia: "/quienes-somos/historia",
  "premios-y-honores": "/quienes-somos/premios",
  "objetivos-logrados": "/quienes-somos/premios",
  "staff-piel-buenos-aires": "/quienes-somos/equipo",
  "staff-piel-cordoba": "/quienes-somos/equipo",
  "dr-ricardo-bennun": "/quienes-somos/equipo",
  // Noticias y prensa
  noticias: "/quienes-somos/prensa",
  novedades: "/quienes-somos/prensa",
  prensa: "/quienes-somos/prensa",
  difusion: "/quienes-somos/prensa",
  "video-institucional": "/quienes-somos/prensa",
  news: "/quienes-somos/prensa",
  press: "/quienes-somos/prensa",
  "noticia-1-2": "/quienes-somos/prensa",
  "noticia-2": "/quienes-somos/prensa",
  "noticia-3": "/quienes-somos/prensa",
  "noticia-4": "/quienes-somos/prensa",
  "noticia-5": "/quienes-somos/prensa",
  "noticia-6": "/quienes-somos/prensa",
  // Historias de pacientes
  historias: "/historias",
  "historia-1": "/historias",
  "historia-2": "/historias",
  "historia-3": "/historias",
  "historia-4": "/historias",
  "historia-5": "/historias",
  "historia-6": "/historias",
  "testimonios-de-madres": "/historias",
  "testimonios-de-profesionales": "/historias",
  // Tratamiento e información médica
  "modalidad-de-atencion": "/tratamiento/enfoque",
  "publicaciones-cientificas": "/tratamiento/investigacion",
  "informacion-medica": "/labio-leporino",
  "medical-informations": "/labio-leporino",
  "sabia-ud": "/labio-leporino",
  "labio-leporino-que-es-causas-y-tratamiento-asociacion-piel": "/labio-leporino",
  "estimulacion-temprana": "/pacientes/desarrollo",
  "club-de-padres": "/pacientes/acompanamiento",
  // Acceso y ayuda
  "programas-de-ayuda": "/como-acceder/acceso",
  "help-programs": "/como-acceder/acceso",
  "sistema-de-becas": "/como-acceder/acceso",
  "banco-de-leche-y-medicamentos": "/como-acceder/acceso",
  // Sé parte
  donar: "/se-parte/donar",
  "como-colaborar": "/se-parte",
  "como-cololaborar-con-piel": "/se-parte",
  "how-to-help-us": "/se-parte",
  "sistema-de-padrinazgo": "/se-parte/apadrinar",
  "quienes-nos-ayudan": "/se-parte/empresas",
  // Contacto
  contacto: "/contacto",
  contactos: "/contacto",
  "contact-us": "/contacto",
};

const OLD_SITE_PREFIXES = [
  "/web",
  "/web/es",
  "/web/category",
  "/web/index.php",
  "/web/index.php/es",
  "/web/index.php/en",
];

function oldSiteRedirects() {
  return OLD_SITE_PREFIXES.flatMap((prefix) =>
    Object.entries(OLD_SITE_PAGES).flatMap(([slug, destination]) => [
      { source: `${prefix}/${slug}`, destination, permanent: true },
      // Notas sueltas, como /web/index.php/es/novedades/118-designacion-del-dr-bennun-12.
      { source: `${prefix}/${slug}/:rest*`, destination, permanent: true },
    ]),
  );
}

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
       * El sitio anterior vivía en /web: Google lo sigue mostrando (los "sitelinks"
       * de la búsqueda) y las campañas de Meta apuntan ahí. Cada página vieja va a su
       * equivalente nueva, así Google reemplaza el link por el real; lo que no tenga
       * equivalente cae en la home. Los parámetros (fbclid, utm_*) pasan solos.
       */
      ...oldSiteRedirects(),
      { source: "/web", destination: "/", permanent: true },
      { source: "/web/:path*", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
