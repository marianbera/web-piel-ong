import PanelHeader from "@/components/panel/PanelHeader";
import TeamEditor from "@/components/panel/TeamEditor";
import { getTeamGroupsAdmin } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export default async function PanelEquipoPage() {
  const groups = await getTeamGroupsAdmin();

  return (
    <>
      <PanelHeader
        eyebrow="Edición del sitio web"
        title="Equipo médico"
        description="Los profesionales se muestran agrupados por área en la página de Equipo. Podés agregar, editar, reordenar o dar de baja a cualquiera, y subirle la foto."
        publicHref="/quienes-somos/equipo"
      />

      <div className="mt-8">
        <TeamEditor initial={groups} />
      </div>
    </>
  );
}
