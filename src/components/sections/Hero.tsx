"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { SupportIcon } from "@/components/ui/icons";
import type { AdminHeroSlide } from "@/lib/admin/types";

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d={dir === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"}
      />
    </svg>
  );
}

/** Portada del Home. Las diapositivas se editan desde /panel → Portada. */
export default function Hero({ slides }: { slides: AdminHeroSlide[] }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback((i: number) => setIndex((i + count) % count), [count]);

  useEffect(() => {
    if (paused || count <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((prev) => (prev + 1) % count), 7000);
    return () => clearInterval(timer);
  }, [paused, count]);

  return (
    <section aria-roledescription="carrusel" aria-label="Presentación de Asociación PIEL">
      {/* Todas las diapositivas ocupan la misma celda de la grilla: la portada mide lo que
          la más alta y un texto largo cargado desde el panel nunca se corta. */}
      <div
        className="bg-piel-halo relative grid min-h-[34rem] overflow-hidden bg-piel-navy lg:min-h-[42rem]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        {/* Composición decorativa (lado izquierdo, donde irá la foto real). */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-28 top-1/2 hidden h-[34rem] w-[34rem] -translate-y-1/2 rounded-full border border-white/10 lg:block" />
          <div className="absolute -left-10 top-1/2 hidden h-[25rem] w-[25rem] -translate-y-1/2 rounded-full border border-white/10 lg:block" />
          <div className="absolute left-14 top-1/2 hidden h-64 w-64 -translate-y-1/2 rounded-full bg-piel-blue-soft/10 blur-2xl lg:block" />
        </div>

        {slides.map((slide, i) => {
          const isDonate = slide.ctaStyle === "donar";
          // Un solo h1 por página: el de la primera diapositiva.
          const Title = i === 0 ? "h1" : "h2";
          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${count}`}
              aria-hidden={i !== index}
              className={`relative [grid-area:1/1] transition-opacity duration-700 ${
                i === index ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              <Image
                src={slide.image}
                alt={slide.alt}
                fill
                priority={i === 0}
                sizes="100vw"
                className="object-cover"
                style={{ objectPosition: slide.position }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-piel-navy/75 via-piel-navy/45 to-piel-navy/70" />

              <div className="relative mx-auto flex h-full max-w-7xl items-center px-6 pb-24 pt-14 sm:px-10 lg:px-20 lg:py-20 2xl:px-8">
                <div
                  className={`w-full max-w-lg text-white lg:w-[46%] ${
                    slide.align === "left" ? "lg:mr-auto" : "lg:ml-auto"
                  }`}
                >
                  <Title className="break-words font-heading text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-6xl">
                    {slide.title}
                  </Title>
                  {slide.subtitle && (
                    <p className="mt-5 text-lg leading-relaxed text-gray-300">{slide.subtitle}</p>
                  )}
                  {slide.ctaLabel && slide.ctaHref && (
                    <Link
                      href={slide.ctaHref}
                      tabIndex={i === index ? undefined : -1}
                      className={`mt-9 inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 text-sm font-semibold transition ${
                        isDonate
                          ? "bg-piel-burgundy text-white hover:bg-piel-burgundy/90"
                          : "bg-white text-piel-navy hover:bg-white/90"
                      }`}
                    >
                      {isDonate && <SupportIcon className="h-5 w-5" />}
                      {slide.ctaLabel}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Diapositiva anterior"
              onClick={() => go(index - 1)}
              className="absolute bottom-4 left-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/5 text-white backdrop-blur-sm transition hover:bg-white hover:text-piel-navy sm:left-6 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2"
            >
              <Chevron dir="left" />
            </button>
            <button
              type="button"
              aria-label="Diapositiva siguiente"
              onClick={() => go(index + 1)}
              className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/5 text-white backdrop-blur-sm transition hover:bg-white hover:text-piel-navy sm:right-6 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2"
            >
              <Chevron dir="right" />
            </button>

            <div className="absolute bottom-7 left-1/2 flex -translate-x-1/2 items-center gap-2.5">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Ir a la diapositiva ${i + 1}`}
                  aria-current={i === index}
                  onClick={() => go(i)}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    i === index ? "w-8 bg-white" : "w-2.5 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
          </>
        )}

        {/* Franja de marca al pie del hero. */}
        <div aria-hidden className="accent-bar-h absolute inset-x-0 bottom-0 h-1" />
      </div>
    </section>
  );
}
