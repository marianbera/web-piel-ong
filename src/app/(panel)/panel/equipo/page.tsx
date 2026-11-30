import PanelHeader, { StorageNotice } from "@/components/panel/PanelHeader";
import TeamEditor from "@/components/panel/TeamEditor";
import { TEAM_SECTION } from "@/lib/admin/sections";
import { getCollection } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export default async function PanelEquipoPage() {
  const groups = await getCollection("equipo");

  return (
    <>
      <PanelHeader section={TEAM_SECTION} />
      <StorageNotice />
      <TeamEditor initial={groups} />
    </>
  );
}
