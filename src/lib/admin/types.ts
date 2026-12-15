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
  name: string;
  text: string;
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
