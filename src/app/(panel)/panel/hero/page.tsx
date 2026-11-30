import HeroEditor from "@/components/panel/HeroEditor";
import PanelHeader, { StorageNotice } from "@/components/panel/PanelHeader";
import { HERO_SECTION } from "@/lib/admin/sections";
import { getCollection } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

export default async function PanelHeroPage() {
  const slides = await getCollection("hero");

  return (
    <>
      <PanelHeader section={HERO_SECTION} />
      <StorageNotice />
      <HeroEditor initial={slides} />
    </>
  );
}
