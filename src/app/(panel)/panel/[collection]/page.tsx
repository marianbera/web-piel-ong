import { notFound } from "next/navigation";
import CollectionEditor from "@/components/panel/CollectionEditor";
import PanelHeader, { StorageNotice } from "@/components/panel/PanelHeader";
import { SCHEMAS } from "@/lib/admin/schemas";
import { PANEL_GROUPS } from "@/lib/admin/sections";
import { getCollection } from "@/lib/admin/store";

export const dynamic = "force-dynamic";

/** Prensa, Historias, Logos, Premios y Obras sociales: mismo editor, distinto esquema. */
export default async function PanelCollectionPage({
  params,
}: {
  params: Promise<{ collection: string }>;
}) {
  const { collection } = await params;
  if (!Object.hasOwn(SCHEMAS, collection)) notFound();
  const name = collection as keyof typeof SCHEMAS;

  const section = PANEL_GROUPS.flatMap((group) => group.sections).find(
    (item) => item.href === `/panel/${name}`
  )!;
  const rows = (await getCollection(name)) as never;

  return (
    <>
      <PanelHeader section={section} />
      <StorageNotice />
      {/* La key evita que el borrador de una sección quede al pasar a otra. */}
      <CollectionEditor key={name} collection={name} initial={rows} />
    </>
  );
}
