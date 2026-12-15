import CollectionEditor from "@/components/panel/CollectionEditor";
import PanelHeader from "@/components/panel/PanelHeader";
import { getCollection } from "@/lib/admin/store";
import { SCHEMAS } from "@/lib/admin/schemas";

/** Página estándar de una colección del panel: encabezado + editor genérico. */
export default async function CollectionPage({
  collection,
  noun,
}: {
  collection: keyof typeof SCHEMAS;
  noun: string;
}) {
  const schema = SCHEMAS[collection];
  const rows = (await getCollection(collection)) as never;

  return (
    <>
      <PanelHeader
        eyebrow="Edición del sitio web"
        title={schema.title}
        description={schema.description}
        publicHref={schema.publicHref}
      />
      <div className="mt-8">
        <CollectionEditor collection={collection} schema={schema} initial={rows} noun={noun} />
      </div>
    </>
  );
}
