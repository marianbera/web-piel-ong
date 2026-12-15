"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Hero from "@/components/sections/Hero";
import ImageField from "@/components/panel/ImageField";
import RowShell from "@/components/panel/RowShell";
import SaveBar from "@/components/panel/SaveBar";
import { usePanelSave } from "@/components/panel/usePanelSave";
import { inputClass, labelClass, secondaryButton } from "@/components/panel/ui";
import type { AdminHeroSlide } from "@/lib/admin/types";
import type { HeroSlide } from "@/types/home";

/** Encuadres posibles de la foto (valor CSS de object-position). */
const POSITIONS = [
  { value: "center", label: "Centrado" },
  { value: "center 35%", label: "Un poco más arriba" },
  { value: "center top", label: "Arriba (caras en la parte superior)" },
  { value: "center 65%", label: "Un poco más abajo" },
  { value: "center bottom", label: "Abajo" },
  { value: "left center", label: "Hacia la izquierda" },
  { value: "right center", label: "Hacia la derecha" },
];

const LINK_SUGERIDOS = [
  { href: "/se-parte/donar", label: "Donar" },
  { href: "/quienes-somos/nosotros", label: "Nosotros" },
  { href: "/como-acceder/consultas", label: "Solicitar consulta" },
  { href: "/labio-leporino", label: "Labio leporino" },
  { href: "/se-parte", label: "Sé parte" },
];

const emptySlide = (): AdminHeroSlide => ({
  id: crypto.randomUUID(),
  image: "",
  alt: "",
  position: "center",
  align: "right",
  title: "",
  subtitle: "",
  ctaLabel: "",
  ctaHref: "",
  ctaStyle: "claro",
});

function toHeroSlide(slide: AdminHeroSlide): HeroSlide {
  return {
    image: slide.image ? { src: slide.image, alt: slide.alt, position: slide.position } : undefined,
    align: slide.align,
    title: slide.title || "Título de la diapositiva",
    subtitle: slide.subtitle,
    cta: {
      label: slide.ctaLabel,
      href: slide.ctaHref || "#",
      icon: slide.ctaStyle === "donar" ? "heart" : undefined,
    },
  };
}

/** Miniatura estática de una diapositiva, para ver el encuadre mientras se edita. */
function SlideThumb({ slide }: { slide: AdminHeroSlide }) {
  const donate = slide.ctaStyle === "donar";
  return (
    <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-piel-navy shadow-[0_16px_40px_-16px_rgb(30_26_71/0.6)]">
      {slide.image ? (
        <>
          <Image
            src={slide.image}
            alt=""
            fill
            sizes="(min-width: 1280px) 40vw, 90vw"
            className="object-cover"
            style={{ objectPosition: slide.position || "center" }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-piel-navy/75 via-piel-navy/45 to-piel-navy/70" />
        </>
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-white/50">
          Subí una foto para ver la vista previa
        </div>
      )}
      <div
        className={`absolute inset-y-0 flex w-1/2 flex-col justify-center p-5 text-white ${
          slide.align === "left" ? "left-0" : "right-0"
        }`}
      >
        <p className="font-heading text-lg font-bold leading-tight sm:text-xl">
          {slide.title || <span className="text-white/40">Título</span>}
        </p>
        {slide.subtitle && (
          <p className="mt-2 line-clamp-3 text-[0.65rem] leading-snug text-gray-300">{slide.subtitle}</p>
        )}
        {slide.ctaLabel && (
          <span
            className={`mt-3 inline-flex w-fit rounded-full px-3 py-1 text-[0.6rem] font-semibold ${
              donate ? "bg-piel-burgundy text-white" : "bg-white text-piel-navy"
            }`}
          >
            {donate && "♥ "}
            {slide.ctaLabel}
          </span>
        )}
      </div>
      <span className="glass-dark absolute left-3 top-3 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold text-white">
        Vista previa
      </span>
    </div>
  );
}

/** Ancho (px) al que se dibuja el carrusel antes de achicarlo: el de una pantalla de escritorio. */
const PREVIEW_WIDTH = 1280;

/**
 * Dibuja su contenido al ancho de un escritorio y lo achica para que entre en el
 * contenedor: se ve igual que en el sitio, pero sin ocupar toda la pantalla.
 */
function ScaledPreview({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const update = () => {
      const s = o.clientWidth / PREVIEW_WIDTH;
      setScale(s);
      setHeight(i.offsetHeight * s);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(o);
    observer.observe(i);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={outer} className="relative overflow-hidden" style={{ height: height || undefined }}>
      <div
        ref={inner}
        className="origin-top-left"
        style={{ width: PREVIEW_WIDTH, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Editor del carrusel del inicio: fotos, textos y botón de cada diapositiva.
 * Arriba se ve el carrusel real (el mismo componente de la home) con lo que se
 * está editando, antes de guardar.
 */
export default function HeroEditor({ initial }: { initial: AdminHeroSlide[] }) {
  const [slides, setSlides] = useState<AdminHeroSlide[]>(initial);
  const [showPreview, setShowPreview] = useState(true);
  const { save, state, error } = usePanelSave("hero");

  const patch = (index: number, value: Partial<AdminHeroSlide>) =>
    setSlides((current) => current.map((s, i) => (i === index ? { ...s, ...value } : s)));

  const move = (from: number, to: number) =>
    setSlides((current) => {
      if (to < 0 || to >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });

  const preview = useMemo(() => slides.map(toHeroSlide), [slides]);

  return (
    <div>
      <section className="glass rounded-[2rem] p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-3 pt-1">
          <div>
            <h2 className="font-semibold text-piel-navy">Así se ve el carrusel</h2>
            <p className="text-xs text-piel-text/60">
              Se actualiza mientras escribís. Los cambios recién se publican al guardar.
            </p>
          </div>
          <button type="button" className={secondaryButton} onClick={() => setShowPreview((v) => !v)}>
            {showPreview ? "Ocultar vista previa" : "Mostrar vista previa"}
          </button>
        </div>
        {showPreview && preview.length > 0 && (
          <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-white/80 bg-white/70 shadow-[0_20px_50px_-24px_rgb(30_26_71/0.55)]">
            {/* Barra de navegador, para que se lea como "así se ve la web". */}
            <div className="flex items-center gap-1.5 border-b border-piel-navy/10 px-3 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-piel-burgundy/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-piel-blue-soft/80" />
              <span className="h-2.5 w-2.5 rounded-full bg-piel-navy/25" />
              <span className="ml-3 truncate rounded-full bg-piel-navy/5 px-3 py-0.5 text-[0.65rem] text-piel-text/55">
                asociacion-piel.org.ar
              </span>
            </div>
            <ScaledPreview>
              {/* La key reinicia el carrusel cuando cambia la cantidad de diapositivas. */}
              <Hero key={preview.length} slides={preview} />
            </ScaledPreview>
          </div>
        )}
      </section>

      <h2 className="mt-10 text-xl font-bold text-piel-navy">Diapositivas</h2>
      <p className="mt-1 text-sm text-piel-text/65">
        Cada diapositiva necesita foto y título. El orden de la lista es el orden del carrusel.
      </p>

      <ul className="mt-5 grid gap-5">
        {slides.map((slide, index) => (
          <RowShell
            key={slide.id}
            title={slide.title}
            index={index}
            total={slides.length}
            onMove={move}
            onRemove={(i) => {
              if (slides.length <= 1) {
                window.alert("El carrusel tiene que tener al menos una diapositiva.");
                return;
              }
              setSlides((current) => current.filter((_, j) => j !== i));
            }}
            aside={<SlideThumb slide={slide} />}
          >
            <ImageField
              label="Foto"
              shape="wide"
              help="Apaisada, de al menos 1920 × 1080 px. Se oscurece un poco para que el texto se lea."
              value={slide.image || undefined}
              onChange={(src) => patch(index, { image: src ?? "" })}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className={labelClass}>Encuadre de la foto</span>
                <select
                  className={inputClass}
                  value={slide.position}
                  onChange={(event) => patch(index, { position: event.target.value })}
                >
                  {!POSITIONS.some((p) => p.value === slide.position) && (
                    <option value={slide.position}>Personalizado ({slide.position})</option>
                  )}
                  {POSITIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className={labelClass}>Lado del texto</span>
                <select
                  className={inputClass}
                  value={slide.align}
                  onChange={(event) => patch(index, { align: event.target.value as AdminHeroSlide["align"] })}
                >
                  <option value="right">Derecha</option>
                  <option value="left">Izquierda</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className={labelClass}>Descripción de la foto</span>
              <input
                className={inputClass}
                value={slide.alt}
                placeholder="Qué se ve en la foto, para personas con lector de pantalla"
                onChange={(event) => patch(index, { alt: event.target.value })}
              />
            </label>

            <label className="block">
              <span className={labelClass}>Título</span>
              <input
                className={inputClass}
                value={slide.title}
                placeholder="¡Súmate!"
                onChange={(event) => patch(index, { title: event.target.value })}
              />
            </label>

            <label className="block">
              <span className={labelClass}>
                Texto <span className="font-normal text-piel-text/50">(opcional)</span>
              </span>
              <textarea
                rows={3}
                className={inputClass}
                value={slide.subtitle}
                placeholder="Una o dos frases debajo del título"
                onChange={(event) => patch(index, { subtitle: event.target.value })}
              />
            </label>

            <fieldset className="rounded-2xl border border-white/70 bg-white/40 p-4">
              <legend className="px-1 text-sm font-semibold text-piel-navy">Botón</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className={labelClass}>
                    Texto del botón <span className="font-normal text-piel-text/50">(vacío = sin botón)</span>
                  </span>
                  <input
                    className={inputClass}
                    value={slide.ctaLabel}
                    placeholder="Conocenos"
                    onChange={(event) => patch(index, { ctaLabel: event.target.value })}
                  />
                </label>
                <label className="block">
                  <span className={labelClass}>Estilo</span>
                  <select
                    className={inputClass}
                    value={slide.ctaStyle}
                    onChange={(event) =>
                      patch(index, { ctaStyle: event.target.value as AdminHeroSlide["ctaStyle"] })
                    }
                  >
                    <option value="claro">Blanco</option>
                    <option value="donar">Bordó con corazón (donar)</option>
                  </select>
                </label>
              </div>
              <label className="mt-4 block">
                <span className={labelClass}>Link del botón</span>
                <input
                  className={inputClass}
                  value={slide.ctaHref}
                  placeholder="/se-parte/donar o https://…"
                  onChange={(event) => patch(index, { ctaHref: event.target.value })}
                />
              </label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {LINK_SUGERIDOS.map((link) => (
                  <button
                    key={link.href}
                    type="button"
                    onClick={() => patch(index, { ctaHref: link.href })}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      slide.ctaHref === link.href
                        ? "border-piel-navy bg-piel-navy text-white"
                        : "border-white/80 bg-white/60 text-piel-navy hover:bg-white"
                    }`}
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </fieldset>
          </RowShell>
        ))}
      </ul>

      <button type="button" onClick={() => setSlides((current) => [...current, emptySlide()])} className={`mt-5 ${secondaryButton}`}>
        + Agregar diapositiva
      </button>
      {slides.length >= 5 && (
        <p className="mt-2 text-xs text-piel-text/60">
          Más de 4 o 5 diapositivas suelen no verse: el carrusel cambia cada 7 segundos.
        </p>
      )}

      <SaveBar
        state={state}
        error={error}
        count={slides.length}
        noun="diapositiva"
        onSave={() => void save(slides)}
      />
    </div>
  );
}
