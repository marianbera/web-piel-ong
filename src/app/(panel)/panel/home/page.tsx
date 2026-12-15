import HeroEditor from "@/components/panel/HeroEditor";
import PanelHeader from "@/components/panel/PanelHeader";
import { getHeroSlidesAdmin } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export default async function PanelHomePage() {
  const slides = await getHeroSlidesAdmin();

  return (
    <>
      <PanelHeader
        eyebrow="Edición del sitio web"
        title="Inicio"
        description="El carrusel de la portada: las fotos, los títulos, los textos y el botón de cada diapositiva. Podés agregar, quitar y reordenar diapositivas."
        publicHref="/"
      />
      <div className="mt-8">
        <HeroEditor initial={slides} />
      </div>
    </>
  );
}
