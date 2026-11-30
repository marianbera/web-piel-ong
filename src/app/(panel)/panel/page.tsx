import Link from "next/link";
import BlobShape from "@/components/brand/BlobShape";
import WarpGrid from "@/components/brand/WarpGrid";
import { StorageNotice } from "@/components/panel/PanelHeader";
import SectionIcon from "@/components/panel/SectionIcon";
import { SCHEMAS } from "@/lib/admin/schemas";
import { PANEL_GROUPS } from "@/lib/admin/sections";
import { getCollection } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/**
 * Cuánto hay cargado en cada sección y qué le falta. Si una no se puede leer, su
 * tarjeta va sin el dato: el inicio no se cae por eso.
 */
async function summaries() {
  const result: Record<string, { text: string; pending?: string }> = {};

  await Promise.allSettled([
    getCollection("hero").then((slides) => {
      result["/panel/hero"] = { text: plural(slides.length, "diapositiva", "diapositivas") };
    }),
    getCollection("equipo").then((groups) => {
      const members = groups.flatMap((group) => group.members);
      const missing = members.filter((member) => !member.photo).length;
      result["/panel/equipo"] = {
        text: plural(members.length, "profesional", "profesionales"),
        pending: missing > 0 ? `${plural(missing, "foto", "fotos")} por cargar` : undefined,
      };
    }),
    ...(Object.keys(SCHEMAS) as (keyof typeof SCHEMAS)[]).map(async (key) => {
      const { noun } = SCHEMAS[key];
      const count = (await getCollection(key)).length;
      result[`/panel/${key}`] =
        count === 0
          ? { text: "Sin cargar", pending: "Por cargar" }
          : { text: plural(count, noun.one, noun.many) };
    }),
  ]);

  return result;
}

export default async function PanelHome() {
  const summary = await summaries();

  return (
    <>
      <div className="bg-piel-gradient-navy relative mb-8 overflow-hidden rounded-[2rem] px-6 py-9 text-white shadow-xl sm:rounded-[2.5rem] sm:px-10 sm:py-12">
        <WarpGrid amplitude={6} color="white" opacity={0.1} fade="right" />
        <BlobShape
          variant="star"
          color="blueSoft"
          opacity={0.18}
          float="slow"
          className="absolute -right-6 -top-10 h-44 w-44"
        />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
            Asociación PIEL
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">¿Qué querés actualizar hoy?</h1>
          <p className="mt-3 max-w-xl text-white/80">
            Elegí una sección, hacé los cambios y tocá Guardar: se publican en el momento.
          </p>
        </div>
      </div>

      <StorageNotice />

      <ul className="grid gap-4 sm:grid-cols-2">
        {PANEL_GROUPS.flatMap((group) => group.sections).map((section) => {
          const info = summary[section.href];
          return (
            <li key={section.href}>
              <Link
                href={section.href}
                className="group flex h-full items-start gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-piel-navy/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-6"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-piel-blue-soft/30 text-piel-navy transition duration-300 group-hover:bg-piel-navy group-hover:text-white">
                  <SectionIcon icon={section.icon} className="h-7 w-7" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col self-stretch">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="text-lg font-semibold text-piel-navy">{section.title}</span>
                    {info && <span className="text-sm text-piel-text/60">{info.text}</span>}
                  </span>
                  <span className="mt-1 flex-1 text-sm text-piel-text/70">
                    {section.description}
                  </span>
                  <span className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="inline-flex items-center gap-2 font-semibold text-piel-navy">
                      {section.publicPath ? "Editar" : "Ver"}
                      <span aria-hidden className="transition-transform group-hover:translate-x-1">
                        →
                      </span>
                    </span>
                    {info?.pending && (
                      <span className="rounded-full bg-piel-burgundy/10 px-3 py-1 text-xs font-semibold text-piel-burgundy">
                        {info.pending}
                      </span>
                    )}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <p className="mt-10 max-w-3xl text-sm text-piel-text/65">
        Los textos institucionales y médicos (qué es PIEL, el enfoque, la información para familias)
        no se editan desde acá a propósito: están revisados por profesionales. Para cambiarlos,
        escribile al equipo de desarrollo.
      </p>
    </>
  );
}
