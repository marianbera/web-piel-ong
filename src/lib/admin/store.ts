import { unstable_cache } from "next/cache";
import { isAzureBlobConfigured, panelContainer } from "@/lib/admin/azureBlob";
import { equipoContent, premiosContent, prensaContent } from "@/lib/content/quienes-somos";
import { obrasSocialesContent } from "@/lib/content/como-acceder";
import { colaboradores, empresas } from "@/lib/content/colaboradores";
import { heroSlides } from "@/lib/content/home";
import type { HeroSlide } from "@/types/home";
import { completarDonar } from "@/lib/admin/donar";
import type {
  AdminAward,
  AdminDonarConfig,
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
type BlobName = CollectionName | "historias" | "donar";

const blobPath = (name: BlobName) => `contenido/${name}.json`;

export function isStoreConfigured() {
  return isAzureBlobConfigured();
}

/** Etiqueta de caché de cada colección: el guardado del panel la invalida. */
export const cacheTag = (name: BlobName) => `panel:${name}`;

/**
 * Lee el JSON con el SDK, contra la API: siempre lo último guardado, sin cachés de
 * por medio. Lo usa el panel; las páginas públicas pasan por `readCached`.
 */
async function read<T>(name: BlobName, seed: T): Promise<T> {
  if (!isStoreConfigured()) return seed;

  try {
    const buffer = await panelContainer().getBlockBlobClient(blobPath(name)).downloadToBuffer();
    return JSON.parse(buffer.toString("utf8")) as T;
  } catch (error) {
    // Nadie guardó nunca esa sección: se usa la semilla del código.
    if ((error as { statusCode?: number }).statusCode === 404) return seed;
    // JSON ilegible o problema de conexión: se usa la semilla del código.
    console.error(`[panel] no se pudo leer ${name} del almacenamiento`, error);
    return seed;
  }
}

/**
 * Lectura para las páginas públicas: guarda el JSON en la caché de Next.js, así una
 * visita no espera un viaje a Azure Blob por cada sección. Guardar desde el panel
 * invalida la etiqueta (`api/panel/save`) y el cambio se ve en la visita siguiente.
 * El vencimiento de una hora es solo una red de seguridad.
 */
function readCached<T>(name: BlobName, seed: T): Promise<T> {
  return unstable_cache(() => read(name, seed), ["panel", name], {
    tags: [cacheTag(name)],
    revalidate: 3600,
  })();
}

export async function write<T>(name: CollectionName | "donar", data: T): Promise<void> {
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

/** Para el panel (sin caché). */
export const getHeroSlidesAdmin = () => read<AdminHeroSlide[]>("hero", seedHero);

/** Diapositivas del hero en el formato que usa la home. */
export async function getHeroSlides(): Promise<HeroSlide[]> {
  const slides = await readCached<AdminHeroSlide[]>("hero", seedHero);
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

export const getTeamGroups = () => readCached<AdminTeamGroup[]>("equipo", seedEquipo);
export const getPressItems = () => readCached<AdminPressItem[]>("prensa", seedPrensa);
export const getStories = () => readCached<AdminStory[]>("historias", []);
export const getLogos = () => readCached<AdminLogo[]>("logos", seedLogos);
export const getAwards = () => readCached<AdminAward[]>("premios", seedPremios);
export const getCoverages = () => readCached<AdminCoverage[]>("obras-sociales", seedCoberturas);

/** Para el panel (sin caché). */
export const getTeamGroupsAdmin = () => read<AdminTeamGroup[]>("equipo", seedEquipo);

/**
 * Montos y datos bancarios de Donar. La página pública y el checkout leen la
 * misma versión (con caché), así el servidor acepta exactamente los montos que
 * se muestran.
 */
export const getDonarConfig = async () =>
  completarDonar(await readCached<Partial<AdminDonarConfig> | null>("donar", null));

/** Para el panel (sin caché). */
export const getDonarConfigAdmin = async () =>
  completarDonar(await read<Partial<AdminDonarConfig> | null>("donar", null));

/** Lector genérico por nombre, para el panel: sin caché, siempre lo último guardado. */
export async function getCollection(name: CollectionName) {
  switch (name) {
    case "hero":
      return getHeroSlidesAdmin();
    case "equipo":
      return getTeamGroupsAdmin();
    case "prensa":
      return read<AdminPressItem[]>("prensa", seedPrensa);
    case "logos":
      return read<AdminLogo[]>("logos", seedLogos);
    case "premios":
      return read<AdminAward[]>("premios", seedPremios);
    case "obras-sociales":
      return read<AdminCoverage[]>("obras-sociales", seedCoberturas);
  }
}
