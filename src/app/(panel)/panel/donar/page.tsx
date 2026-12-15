import DonarEditor from "@/components/panel/DonarEditor";
import PanelHeader from "@/components/panel/PanelHeader";
import { getDonarConfigAdmin } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export default async function PanelDonarPage() {
  const config = await getDonarConfigAdmin();

  return (
    <>
      <PanelHeader
        eyebrow="Edición del sitio web"
        title="Donaciones"
        description="Los montos que se ofrecen en la página de Donar, para el aporte mensual y para la donación por única vez, y los datos de la cuenta bancaria para transferir."
        publicHref="/se-parte/donar"
      />
      <div className="mt-8">
        <DonarEditor initial={config} />
      </div>
    </>
  );
}
