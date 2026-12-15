import { isAzureBlobConfigured, panelContainer } from "@/lib/admin/azureBlob";
import { equipoContent, premiosContent, prensaContent } from "@/lib/content/quienes-somos";
import { obrasSocialesContent } from "@/lib/content/como-acceder";
import { colaboradores, empresas } from "@/lib/content/colaboradores";
import { heroSlides } from "@/lib/content/home";
import type { HeroSlide } from "@/types/home";
import type {
  AdminAward,
  AdminHeroSlide,
  AdminCoverage,
  AdminLogo,
  AdminPressItem,
  AdminStory,
  AdminTeamGroup,
  CollectionName,
} from "@/lib/admin/types";

/**
 * Almacenamiento del contenido editable desde `/panel`.
 *
 * Lo que se guarda desde el panel no puede ir al disco del servidor: se pierde en
 * cada despliegue. Por eso cada colección es un JSON en **Azure Blob Storage**.
 *
 * Si el blob todavía no existe (nadie guardó nunca esa sección), se devuelve la
 * semilla: el contenido que vive en `lib/content/*`. Así el sitio funciona igual
 * sin haber tocado el panel, y el panel abre con los datos reales cargados en vez
 * de en blanco.
 *
 * Requiere `AZURE_STORAGE_CONNECTION_STRING` (ver `azureBlob.ts`). Sin ella, la
 * lectura cae a las semillas (el sitio se ve bien) y el guardado devuelve un
 * error explicando qué falta.
 */

/** Ruta del JSON de cada colección dentro del contenedor. */
/**
 * Las historias ya no se editan desde el panel, pero la página pública sigue
 * mostrando lo que se haya guardado antes.
 */
type BlobName = CollectionName | "historias";

const blobPath = (name: BlobName) => `contenido/${name}.json`;

export function isStoreConfigured() {
  return isAzureBlobConfigured();
}

async function read<T>(name: BlobName, seed: T): Promise<T> {
  if (!isStoreConfigured()) return seed;

  try {
    // Se lee con el SDK, contra la API: siempre devuelve lo último guardado, sin
    // cachés de por medio.
    const blob = panelContainer().getBlockBlobClient(blobPath(name));
    if (!(await blob.exists())) return seed;
    const buffer = await blob.downloadToBuffer();
    return JSON.parse(buffer.toString("utf8")) as T;
  } catch (error) {
    // JSON ilegible o problema de conexión: se usa la semilla del código.
    console.error(`[panel] no se pudo leer ${name} del almacenamiento`, error);
    return seed;
  }
}

export async function write<T>(name: CollectionName, data: T): Promise<void> {
  const body = `${JSON.stringify(data, null, 2)}\n`;
  // Ruta fija: cada guardado pisa al anterior.
  await panelContainer()
    .getBlockBlobClient(blobPath(name))
    .upload(body, Buffer.byteLength(body), {
      blobHTTPHeaders: {
        blobContentType: "application/json; charset=utf-8",
        blobCacheControl: "no-cache",
      },
    });
}

/* ── Semillas: el contenido que ya vive en el código ──────────────────────── */

function idFrom(text: string, index: number) {
  const slug = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "item"}-${index}`;
}

const seedHero: AdminHeroSlide[] = heroSlides.map((slide, i) => ({
  id: idFrom(slide.title, i),
  image: slide.image?.src ?? "",
  alt: slide.image?.alt ?? "",
  position: slide.image?.position ?? "center",
  align: slide.align ?? "right",
  title: slide.title,
  subtitle: slide.subtitle,
  ctaLabel: slide.cta.label,
  ctaHref: slide.cta.href,
  ctaStyle: slide.cta.icon === "heart" ? "donar" : "claro",
}));

const seedEquipo: AdminTeamGroup[] = equipoContent.groups.map((group, g) => ({
  id: idFrom(group.title, g),
  title: group.title,
  description: group.description,
  members: group.members.map((member, m) => ({
    id: idFrom(member.name, m),
    name: member.name,
    role: member.role,
    photo: member.photo,
  })),
}));

const seedPremios: AdminAward[] = premiosContent.awards.map((award, i) => ({
  id: idFrom(award.year, i),
  year: award.year,
  text: award.text,
}));

const seedPrensa: AdminPressItem[] = prensaContent.items.map((item, i) => ({
  id: idFrom(item.title, i),
  ...item,
}));

const seedLogos: AdminLogo[] = [
  ...colaboradores.map((logo, i) => ({
    id: idFrom(logo.name, i),
    name: logo.name,
    image: logo.image,
    scope: "colaboradores" as const,
  })),
  ...empresas.map((logo, i) => ({
    id: idFrom(logo.name, colaboradores.length + i),
    name: logo.name,
    image: logo.image,
    scope: "empresas" as const,
  })),
];

const seedCoberturas: AdminCoverage[] = (obrasSocialesContent.coverages ?? []).map(
  (coverage, i) => ({
    id: idFrom(coverage.name, i),
    name: coverage.name,
    logo: coverage.logo,
  })
);

/* ── Lectores usados por las páginas públicas ─────────────────────────────── */

export const getHeroSlidesAdmin = () => read<AdminHeroSlide[]>("hero", seedHero);

/** Diapositivas del hero en el formato que usa la home. */
export async function getHeroSlides(): Promise<HeroSlide[]> {
  const slides = await getHeroSlidesAdmin();
  // Red de seguridad: si lo guardado quedó vacío, la home no se queda sin hero.
  const usable = slides.filter((slide) => slide.title.trim());
  return (usable.length > 0 ? usable : seedHero).map((slide) => ({
    image: slide.image
      ? { src: slide.image, alt: slide.alt, position: slide.position || undefined }
      : undefined,
    align: slide.align,
    title: slide.title,
    subtitle: slide.subtitle,
    cta: {
      label: slide.ctaLabel,
      href: slide.ctaHref,
      icon: slide.ctaStyle === "donar" ? "heart" : undefined,
    },
  }));
}

export const getTeamGroups = () => read<AdminTeamGroup[]>("equipo", seedEquipo);
export const getPressItems = () => read<AdminPressItem[]>("prensa", seedPrensa);
export const getStories = () => read<AdminStory[]>("historias", []);
export const getLogos = () => read<AdminLogo[]>("logos", seedLogos);
export const getAwards = () => read<AdminAward[]>("premios", seedPremios);
export const getCoverages = () => read<AdminCoverage[]>("obras-sociales", seedCoberturas);

/** Lector genérico por nombre, para el panel. */
export async function getCollection(name: CollectionName) {
  switch (name) {
    case "hero":
      return getHeroSlidesAdmin();
    case "equipo":
      return getTeamGroups();
    case "prensa":
      return getPressItems();
    case "logos":
      return getLogos();
    case "premios":
      return getAwards();
    case "obras-sociales":
      return getCoverages();
  }
}
