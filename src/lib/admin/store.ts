import { isAzureBlobConfigured, panelContainer } from "@/lib/admin/azureBlob";
import { equipoContent, premiosContent, prensaContent } from "@/lib/content/quienes-somos";
import { obrasSocialesContent } from "@/lib/content/como-acceder";
import { colaboradores, empresas } from "@/lib/content/colaboradores";
import { heroSlides } from "@/lib/content/home";
import type {
  AdminAward,
  AdminCoverage,
  AdminHeroSlide,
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
const blobPath = (name: CollectionName) => `contenido/${name}.json`;

export function isStoreConfigured() {
  return isAzureBlobConfigured();
}

/** Lo último guardado, o la semilla si esa sección nunca se guardó. Si falla, tira error. */
async function load<T>(name: CollectionName, seed: T): Promise<T> {
  if (!isStoreConfigured()) return seed;
  // Se lee con el SDK, contra la API: siempre devuelve lo último guardado, sin
  // cachés de por medio.
  const blob = panelContainer().getBlockBlobClient(blobPath(name));
  if (!(await blob.exists())) return seed;
  const buffer = await blob.downloadToBuffer();
  return JSON.parse(buffer.toString("utf8")) as T;
}

/** Lectura para el sitio público: ante un problema, muestra la semilla y no se cae. */
async function read<T>(name: CollectionName, seed: T): Promise<T> {
  try {
    return await load(name, seed);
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

const seedHero: AdminHeroSlide[] = heroSlides.map((slide, i) => ({
  id: idFrom(slide.title, i),
  image: slide.image.src,
  alt: slide.image.alt,
  position: slide.image.position ?? "50% 50%",
  align: slide.align ?? "right",
  title: slide.title,
  subtitle: slide.subtitle,
  ctaLabel: slide.cta.label,
  ctaHref: slide.cta.href,
  ctaStyle: slide.cta.icon === "heart" ? "donar" : "normal",
}));

/* ── Lectores usados por las páginas públicas ─────────────────────────────── */

export const getTeamGroups = () => read<AdminTeamGroup[]>("equipo", seedEquipo);
export const getPressItems = () => read<AdminPressItem[]>("prensa", seedPrensa);
export const getStories = () => read<AdminStory[]>("historias", []);
export const getLogos = () => read<AdminLogo[]>("logos", seedLogos);
export const getAwards = () => read<AdminAward[]>("premios", seedPremios);
export const getCoverages = () => read<AdminCoverage[]>("obras-sociales", seedCoberturas);

/** La portada nunca puede quedar vacía: si lo guardado no tiene diapositivas, va la semilla. */
export async function getHeroSlides(): Promise<AdminHeroSlide[]> {
  const slides = await read<AdminHeroSlide[]>("hero", seedHero);
  return Array.isArray(slides) && slides.length > 0 ? slides : seedHero;
}

/** Contenido de cada colección, tipado, para el panel. */
interface CollectionData {
  hero: AdminHeroSlide[];
  equipo: AdminTeamGroup[];
  prensa: AdminPressItem[];
  historias: AdminStory[];
  logos: AdminLogo[];
  premios: AdminAward[];
  "obras-sociales": AdminCoverage[];
}

const SEEDS: CollectionData = {
  hero: seedHero,
  equipo: seedEquipo,
  prensa: seedPrensa,
  historias: [],
  logos: seedLogos,
  premios: seedPremios,
  "obras-sociales": seedCoberturas,
};

/**
 * Lector para el panel. A diferencia de los del sitio, **no** cae a la semilla si la
 * lectura falla: el panel abriría con el contenido viejo y, al guardar, pisaría todo
 * lo que PIEL había cargado. Con un error, el panel avisa y no deja editar.
 */
export function getCollection<N extends CollectionName>(name: N): Promise<CollectionData[N]> {
  return load(name, SEEDS[name]);
}
