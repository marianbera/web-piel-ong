import Image from "next/image";
import Reveal from "@/components/ui/Reveal";
import RichText from "@/components/ui/RichText";
import type { AdminStory } from "@/lib/admin/types";

/**
 * Historias reales cargadas desde el panel: una debajo de la otra, cada una a todo
 * el ancho de la pantalla. En escritorio la foto ocupa media pantalla hasta el
 * borde y va alternando de lado: la primera con la foto a la derecha, la segunda a
 * la izquierda, y así. En mobile la foto va arriba y el texto abajo.
 */
export default function HistoriasList({ stories }: { stories: AdminStory[] }) {
  return (
    <div>
      {stories.map((story, index) => {
        const photoLeft = index % 2 === 1;
        const paragraphs = story.text
          .split(/\n\s*\n/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean);
        const title = story.name?.trim();

        const text = (
          <Reveal
            className={`w-full max-w-xl ${story.photo ? (photoLeft ? "lg:mr-auto" : "lg:ml-auto") : "mx-auto max-w-3xl"}`}
          >
            {title && <h2 className="text-3xl font-bold text-piel-navy sm:text-4xl">{title}</h2>}
            <div className={`space-y-4 text-lg text-piel-text/80 ${title ? "mt-5" : ""}`}>
              {paragraphs.map((paragraph, i) => (
                <p key={i} className="whitespace-pre-line">
                  <RichText text={paragraph} />
                </p>
              ))}
            </div>
          </Reveal>
        );

        return (
          <article
            key={story.id}
            className={`grid ${story.photo ? "lg:min-h-[34rem] lg:grid-cols-2" : ""} ${
              index % 2 === 0 ? "bg-piel-offwhite" : "bg-white"
            }`}
          >
            {story.photo && (
              <div
                className={`relative aspect-[4/3] w-full lg:aspect-auto lg:h-full ${
                  photoLeft ? "lg:order-1" : "lg:order-2"
                }`}
              >
                <Image
                  src={story.photo}
                  alt={title ? `Historia de ${title}` : "Historia de una familia de PIEL"}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            )}
            <div
              className={`flex items-center px-4 py-12 sm:px-6 lg:py-20 ${
                photoLeft ? "lg:order-2 lg:pl-16 lg:pr-8 xl:pl-24" : "lg:order-1 lg:pl-8 lg:pr-16 xl:pr-24"
              }`}
            >
              {text}
            </div>
          </article>
        );
      })}
    </div>
  );
}
