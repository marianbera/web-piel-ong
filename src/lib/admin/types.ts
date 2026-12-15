/** Contenido editable desde el panel de administración (`/panel`). */

export interface AdminTeamMember {
  id: string;
  name: string;
  role: string;
  /** Ruta de la foto en `public/`. Vacío = se muestran las iniciales. */
  photo?: string;
}

export interface AdminTeamGroup {
  id: string;
  title: string;
  description: string;
  members: AdminTeamMember[];
}

export interface AdminPressItem {
  id: string;
  title: string;
  outlet: string;
  date: string;
  href: string;
  /** "nota" abre el link; "video" además lo marca visualmente como audiovisual. */
  kind: "nota" | "video";
}

export interface AdminStory {
  id: string;
  /** Título opcional de la historia (por ejemplo, el nombre de la familia). */
  name?: string;
  text: string;
  /** URL de la foto (Azure Blob o `public/`). */
  photo?: string;
}

export interface AdminLogo {
  id: string;
  name: string;
  /** Vacío = la tarjeta muestra el nombre. */
  image: string;
  href?: string;
  /** Dónde se muestra: colaboradores (Nosotros) o empresas (Sé parte). */
  scope: "colaboradores" | "empresas";
}

export interface AdminAward {
  id: string;
  year: string;
  text: string;
}

export interface AdminCoverage {
  id: string;
  name: string;
  /** Ruta del logo. Vacío = se muestra el nombre. */
  logo?: string;
}

/** Estilo del botón de una diapositiva del hero. */
export type AdminHeroCtaStyle = "claro" | "donar";

/**
 * Diapositiva del carrusel del inicio. Plana a propósito (sin objetos anidados):
 * así el editor y la validación son simples, y la home la arma en `HeroSlide`.
 */
export interface AdminHeroSlide {
  id: string;
  /** URL de la foto (Azure Blob o `public/`). */
  image: string;
  /** Texto alternativo de la foto, para lectores de pantalla. */
  alt: string;
  /** Encuadre: valor CSS de object-position, por ejemplo "center 35%". */
  position: string;
  /** Lado del texto en escritorio. */
  align: "left" | "right";
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  ctaStyle: AdminHeroCtaStyle;
}

/** Datos de la cuenta para donar por transferencia. Un campo vacío no se muestra. */
export interface AdminDatosBancarios {
  titular: string;
  banco: string;
  cuenta: string;
  cbu: string;
  alias: string;
  cuit: string;
}

/**
 * Configuración de la página Donar (`/panel/donar`). No es una lista como las
 * colecciones: es un solo objeto, guardado en `contenido/donar.json`.
 */
export interface AdminDonarConfig {
  /** Montos fijos del aporte mensual, en pesos (no se puede escribir otro). */
  montosMensuales: number[];
  /** Montos sugeridos de la donación por única vez, en pesos. */
  montosUnicos: number[];
  /** Rango del "otro monto" de la donación por única vez, en pesos. */
  montoUnicoMinimo: number;
  montoUnicoMaximo: number;
  banco: AdminDatosBancarios;
}

/** Nombre de cada colección editable. Es también el nombre del archivo JSON. */
export const COLLECTIONS = [
  "hero",
  "equipo",
  "prensa",
  "historias",
  "logos",
  "premios",
  "obras-sociales",
] as const;

export type CollectionName = (typeof COLLECTIONS)[number];
