"use client";

import { Reorder } from "framer-motion";
import { useState } from "react";
import { Choice, Field, inputClass, outlineButton } from "@/components/panel/fields";
import FocalPicker from "@/components/panel/FocalPicker";
import HeroPreview from "@/components/panel/HeroPreview";
import ImageField from "@/components/panel/ImageField";
import RowShell, { Thumb } from "@/components/panel/RowShell";
import SaveBar from "@/components/panel/SaveBar";
import { moveItem, revealRow, useEditor } from "@/components/panel/useEditor";
import { PlusIcon } from "@/components/ui/icons";
import { HERO_SECTION } from "@/lib/admin/sections";
import type { AdminHeroSlide } from "@/lib/admin/types";
import { mainNav } from "@/lib/content/navigation";

/** Páginas del sitio para elegir a dónde lleva el botón, sin escribir direcciones. */
const PAGES = [
  ...mainNav.map((section) => ({
    label: section.label,
    links: [{ label: `${section.label} (portada)`, href: section.href }, ...section.links],
  })),
  {
    label: "Otras páginas",
    links: [
      { label: "Historias reales", href: "/historias" },
      { label: "Contacto", href: "/contacto" },
    ],
  },
];
const PAGE_HREFS = new Set(PAGES.flatMap((group) => group.links.map((link) => link.href)));

const OTHER = "otro";

/** Portada del Home: agregar, quitar, ordenar y editar sus diapositivas. */
export default function HeroEditor({ initial }: { initial: AdminHeroSlide[] }) {
  const editor = useEditor<AdminHeroSlide>("hero", initial);
  const { rows: slides, setRows: setSlides } = editor;
  const [openId, setOpenId] = useState<string | null>(initial[0]?.id ?? null);

  const patch = (id: string, change: Partial<AdminHeroSlide>) =>
    setSlides((current) =>
      current.map((slide) => (slide.id === id ? { ...slide, ...change } : slide))
    );

  const add = () => {
    const id = crypto.randomUUID();
    setSlides((current) => [
      ...current,
      {
        id,
        image: "",
        alt: "",
        position: "50% 50%",
        align: "left",
        title: "",
        subtitle: "",
        ctaLabel: "",
        ctaHref: "",
        ctaStyle: "normal",
      },
    ]);
    setOpenId(id);
    revealRow(id);
  };

  const save = async () => {
    const problem = await editor.save();
    if (!problem?.id) return;
    setOpenId(problem.id);
    revealRow(problem.id);
  };

  return (
    <div>
      <Reorder.Group
        axis="y"
        values={slides.map((slide) => slide.id)}
        onReorder={(ids: string[]) =>
          setSlides((current) => ids.map((id) => current.find((slide) => slide.id === id)!))
        }
        className="grid grid-cols-1 gap-3"
      >
        {slides.map((slide, index) => {
          const problem = (key: string) => editor.problemOf(slide.id, key);
          return (
            <RowShell
              key={slide.id}
              id={slide.id}
              title={slide.title}
              summary={slide.subtitle}
              badge={index === 0 ? "Se ve primero" : undefined}
              thumb={<Thumb src={slide.image} shape="wide" position={slide.position} />}
              invalid={editor.hasProblems(slide.id)}
              open={openId === slide.id}
              onToggle={() => setOpenId(openId === slide.id ? null : slide.id)}
              index={index}
              total={slides.length}
              onMove={(from, to) => setSlides((current) => moveItem(current, from, to))}
              onRemove={() =>
                editor.removeWithUndo(`Se quitó ${slide.title || "la diapositiva"}`, (current) =>
                  current.filter((other) => other.id !== slide.id)
                )
              }
            >
              <HeroPreview slide={slide} />

              <div className="mt-7 grid gap-5 sm:grid-cols-2">
                <Field label="Título" error={problem("title")}>
                  <input
                    className={inputClass(Boolean(problem("title")))}
                    aria-invalid={Boolean(problem("title"))}
                    value={slide.title}
                    maxLength={80}
                    placeholder="Corto y grande"
                    onChange={(event) => patch(slide.id, { title: event.target.value })}
                  />
                </Field>
                <Choice
                  label="Lado del texto"
                  value={slide.align}
                  options={[
                    { value: "left", label: "Izquierda" },
                    { value: "right", label: "Derecha" },
                  ]}
                  onChange={(align) => patch(slide.id, { align })}
                />
                <Field label="Texto" optional className="sm:col-span-2">
                  <textarea
                    rows={3}
                    className={inputClass()}
                    value={slide.subtitle}
                    maxLength={360}
                    placeholder="Una o dos frases"
                    onChange={(event) => patch(slide.id, { subtitle: event.target.value })}
                  />
                </Field>

                <div className="sm:col-span-2">
                  <ImageField
                    label="Foto"
                    shape="wide"
                    help="Mejor una foto horizontal y grande. Si hay pacientes o familias, hace falta su autorización."
                    error={problem("image") ?? problem("position")}
                    value={slide.image}
                    onChange={(image) =>
                      patch(slide.id, { image: image ?? "", position: "50% 50%" })
                    }
                    preview={
                      <FocalPicker
                        src={slide.image}
                        position={slide.position}
                        onChange={(position) => patch(slide.id, { position })}
                      />
                    }
                  />
                </div>
                <Field
                  label="Descripción de la foto"
                  optional
                  className="sm:col-span-2"
                  help="Se la leen a las personas ciegas. Contá qué se ve: “Una mamá con su bebé en el consultorio”."
                >
                  <input
                    className={inputClass()}
                    value={slide.alt}
                    onChange={(event) => patch(slide.id, { alt: event.target.value })}
                  />
                </Field>

                <Field label="Texto del botón" optional help="Vacío: la diapositiva no lleva botón.">
                  <input
                    className={inputClass()}
                    value={slide.ctaLabel}
                    maxLength={30}
                    placeholder="Conocenos"
                    onChange={(event) => patch(slide.id, { ctaLabel: event.target.value })}
                  />
                </Field>
                <LinkField
                  value={slide.ctaHref}
                  error={problem("ctaHref")}
                  onChange={(ctaHref) => patch(slide.id, { ctaHref })}
                />
                <Choice
                  label="Estilo del botón"
                  value={slide.ctaStyle}
                  options={[
                    { value: "normal", label: "Blanco" },
                    { value: "donar", label: "Donar (burdeos)" },
                  ]}
                  onChange={(ctaStyle) => patch(slide.id, { ctaStyle })}
                />
              </div>
            </RowShell>
          );
        })}
      </Reorder.Group>

      <button type="button" onClick={add} className={`mt-5 ${outlineButton}`}>
        <PlusIcon aria-hidden className="h-4 w-4" />
        Agregar diapositiva
      </button>

      <SaveBar
        state={editor.state}
        error={editor.error}
        dirty={editor.dirty}
        summary={`${slides.length} ${slides.length === 1 ? "diapositiva" : "diapositivas"}`}
        publicPath={HERO_SECTION.publicPath!}
        undo={editor.undo}
        onUndo={editor.undoRemove}
        onDiscard={editor.discard}
        onSave={() => void save()}
      />
    </div>
  );
}

/** Destino del botón: una página del sitio de la lista, u otro link escrito a mano. */
function LinkField({
  value,
  error,
  onChange,
}: {
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const [custom, setCustom] = useState(value !== "" && !PAGE_HREFS.has(value));

  return (
    <div>
      <Field label="A dónde lleva el botón" error={custom ? undefined : error}>
        <select
          className={inputClass(Boolean(error) && !custom)}
          aria-invalid={Boolean(error) && !custom}
          value={custom ? OTHER : value}
          onChange={(event) => {
            const isOther = event.target.value === OTHER;
            setCustom(isOther);
            onChange(isOther ? "" : event.target.value);
          }}
        >
          <option value="">Elegir una página…</option>
          {PAGES.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.links.map((link) => (
                <option key={link.href} value={link.href}>
                  {link.label}
                </option>
              ))}
            </optgroup>
          ))}
          <option value={OTHER}>Otro link…</option>
        </select>
      </Field>
      {custom && (
        <Field label="Link" error={error} className="mt-4">
          <input
            className={inputClass(Boolean(error))}
            aria-invalid={Boolean(error)}
            value={value}
            placeholder="https://…"
            onChange={(event) => onChange(event.target.value)}
          />
        </Field>
      )}
    </div>
  );
}
