import Image from "next/image";
import { SupportIcon } from "@/components/ui/icons";
import { isAllowedImage } from "@/lib/admin/validate";
import type { AdminHeroSlide } from "@/lib/admin/types";

/**
 * Cómo se va a ver la diapositiva en el sitio, en computadora y en celular.
 *
 * Replica `sections/Hero` a escala: las medidas van en `cqw` (porcentaje del ancho
 * del marco), calculadas sobre un hero de 1440 px y uno de 390 px. Si cambia el diseño
 * del hero, cambiar acá también.
 */
export default function HeroPreview({ slide }: { slide: AdminHeroSlide }) {
  return (
    <div className="flex items-end gap-4">
      <figure className="min-w-0 flex-1">
        <Frame slide={slide} device="desktop" />
        <figcaption className="mt-2 text-xs text-piel-text/55">En computadora</figcaption>
      </figure>
      <figure className="w-[22%] shrink-0">
        <Frame slide={slide} device="mobile" />
        <figcaption className="mt-2 text-xs text-piel-text/55">En celular</figcaption>
      </figure>
    </div>
  );
}

function Frame({ slide, device }: { slide: AdminHeroSlide; device: "desktop" | "mobile" }) {
  const desktop = device === "desktop";
  const donate = slide.ctaStyle === "donar";

  return (
    <div
      className={`@container relative grid overflow-hidden bg-piel-navy shadow-lg ${
        desktop ? "rounded-2xl" : "rounded-xl"
      }`}
    >
      {/* Alto mínimo del hero; como en el sitio, un texto largo lo hace crecer. */}
      <div
        aria-hidden
        className={`[grid-area:1/1] ${desktop ? "aspect-[1440/672]" : "aspect-[390/544]"}`}
      />
      {isAllowedImage(slide.image) && (
        <Image
          src={slide.image}
          alt=""
          fill
          sizes={desktop ? "700px" : "200px"}
          className="object-cover"
          style={{ objectPosition: slide.position }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-piel-navy/75 via-piel-navy/45 to-piel-navy/70" />

      <div
        className={`relative flex items-center [grid-area:1/1] ${
          desktop ? "px-[7.8cqw] py-[5.5cqw]" : "px-[6.2cqw] pb-[24.6cqw] pt-[14.4cqw]"
        }`}
      >
        <div
          className={`text-white ${desktop ? "w-[35.5cqw]" : "w-full"} ${
            desktop && slide.align === "right" ? "ml-auto" : ""
          }`}
        >
          <p
            className={`break-words font-heading font-bold leading-[1.05] ${
              desktop ? "text-[4.17cqw]" : "text-[9.2cqw]"
            }`}
          >
            {slide.title || "Título de la diapositiva"}
          </p>
          <p
            className={`leading-relaxed text-gray-300 ${
              desktop ? "mt-[1.4cqw] text-[1.25cqw]" : "mt-[5.1cqw] text-[4.6cqw]"
            }`}
          >
            {slide.subtitle}
          </p>
          {slide.ctaLabel && (
            <span
              className={`inline-flex items-center rounded-full font-semibold ${
                donate ? "bg-piel-burgundy text-white" : "bg-white text-piel-navy"
              } ${
                desktop
                  ? "mt-[2.5cqw] gap-[0.7cqw] px-[2.2cqw] py-[0.95cqw] text-[1cqw]"
                  : "mt-[9.2cqw] gap-[2.6cqw] px-[8.2cqw] py-[3.6cqw] text-[3.6cqw]"
              }`}
            >
              {donate && <SupportIcon className={desktop ? "h-[1.4cqw] w-[1.4cqw]" : "h-[5cqw] w-[5cqw]"} />}
              {slide.ctaLabel}
            </span>
          )}
        </div>
      </div>
      <div className="accent-bar-h absolute inset-x-0 bottom-0 h-0.5" />
    </div>
  );
}
