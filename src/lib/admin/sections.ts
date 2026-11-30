import { SCHEMAS } from "@/lib/admin/schemas";

/** Ícono de cada sección. Los componentes los resuelve `panel/SectionIcon`. */
export type PanelIcon =
  | "home"
  | "image"
  | "team"
  | "news"
  | "heart"
  | "medal"
  | "handshake"
  | "shield"
  | "donations";

export interface PanelSection {
  href: string;
  title: string;
  description: string;
  icon: PanelIcon;
  /** Página del sitio donde se ve. */
  publicPath?: string;
}

export const HERO_SECTION: PanelSection = {
  href: "/panel/hero",
  title: "Portada",
  description: "Las fotos y los textos grandes que se ven al entrar al sitio.",
  icon: "image",
  publicPath: "/",
};

export const TEAM_SECTION: PanelSection = {
  href: "/panel/equipo",
  title: "Equipo médico",
  description: "Los profesionales de cada área, con su especialidad y su foto.",
  icon: "team",
  publicPath: "/quienes-somos/equipo",
};

export const DONATIONS_SECTION: PanelSection = {
  href: "/panel/donaciones",
  title: "Donaciones",
  description: "Quién donó, cuánto y en qué estado está cada aporte.",
  icon: "donations",
};

const COLLECTION_ICON: Record<keyof typeof SCHEMAS, PanelIcon> = {
  prensa: "news",
  historias: "heart",
  logos: "handshake",
  premios: "medal",
  "obras-sociales": "shield",
};

/** Navegación del panel, agrupada como lo piensa quien edita el sitio. */
export const PANEL_GROUPS: { title: string; sections: PanelSection[] }[] = [
  {
    title: "Contenido del sitio",
    sections: [
      HERO_SECTION,
      TEAM_SECTION,
      ...(Object.keys(SCHEMAS) as (keyof typeof SCHEMAS)[]).map((key) => ({
        href: `/panel/${key}`,
        title: SCHEMAS[key].title,
        description: SCHEMAS[key].description,
        icon: COLLECTION_ICON[key],
        publicPath: SCHEMAS[key].publicPath,
      })),
    ],
  },
  { title: "Aportes", sections: [DONATIONS_SECTION] },
];
