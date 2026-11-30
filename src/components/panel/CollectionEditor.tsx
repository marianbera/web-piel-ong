"use client";

import { Reorder } from "framer-motion";
import { useState } from "react";
import { EmptyList, Field, inputClass, outlineButton } from "@/components/panel/fields";
import ImageField from "@/components/panel/ImageField";
import RowShell, { Thumb } from "@/components/panel/RowShell";
import SaveBar from "@/components/panel/SaveBar";
import { moveItem, revealRow, useEditor } from "@/components/panel/useEditor";
import { PlusIcon, SearchIcon } from "@/components/ui/icons";
import { SCHEMAS, type FieldSchema } from "@/lib/admin/schemas";
import { pressCover } from "@/lib/youtube";

type Row = Record<string, string | undefined> & { id: string };

/** A partir de cuántos registros conviene poder buscar. */
const SEARCH_FROM = 8;

const normalize = (value: string) =>
  value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

/** Texto de un campo para mostrar: los `select` muestran su etiqueta, no su valor. */
function display(field: FieldSchema | undefined, value: string | undefined) {
  const label = field?.options?.find((option) => option.value === value)?.label;
  return (label ?? value ?? "").replace(/\*\*/g, "");
}

/**
 * Editor genérico de una colección: alta, baja, edición y reordenamiento de una
 * lista de registros, con los campos que define el esquema. Lo usan todas las
 * secciones del panel salvo Portada y Equipo.
 */
export default function CollectionEditor({
  collection,
  initial,
}: {
  collection: keyof typeof SCHEMAS;
  initial: Row[];
}) {
  const schema = SCHEMAS[collection];
  const editor = useEditor<Row>(collection, initial);
  const { rows, setRows } = editor;
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");

  const fieldOf = (key?: string) => schema.fields.find((field) => field.key === key);
  const filterField = fieldOf(schema.filterKey);
  const imageField = fieldOf(schema.imageKey);

  const filtering = query.trim() !== "" || filter !== "";
  const needle = normalize(query.trim());
  const visible = rows.filter(
    (row) =>
      (!filter || row[schema.filterKey!] === filter) &&
      (!needle || schema.fields.some((field) => normalize(row[field.key] ?? "").includes(needle)))
  );

  const update = (id: string, key: string, value: string | undefined) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, [key]: value } : row)));

  const add = () => {
    const id = crypto.randomUUID();
    const row = {
      id,
      // Los select arrancan con su primera opción para no guardar valores vacíos.
      ...Object.fromEntries(
        schema.fields.map((field) => [field.key, field.options?.[0]?.value ?? ""])
      ),
      ...(filter ? { [schema.filterKey!]: filter } : {}),
    } as Row;
    setRows((current) => (schema.addTo === "start" ? [row, ...current] : [...current, row]));
    setQuery("");
    setOpenId(id);
    revealRow(id);
  };

  const save = async () => {
    const problem = await editor.save();
    if (!problem?.id) return;
    setQuery("");
    setFilter("");
    setOpenId(problem.id);
    revealRow(problem.id);
  };

  const count = `${rows.length} ${rows.length === 1 ? schema.noun.one : schema.noun.many}`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={add} className={outlineButton}>
          <PlusIcon aria-hidden className="h-4 w-4" />
          {schema.addLabel}
        </button>

        {filterField?.options && rows.length > 0 && (
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar la lista">
            {[{ value: "", label: "Todos" }, ...filterField.options].map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  filter === option.value
                    ? "bg-piel-blue-soft/30 text-piel-navy"
                    : "text-piel-text/60 hover:text-piel-navy"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}

        {rows.length >= SEARCH_FROM && (
          <div className="relative ml-auto w-full sm:w-60">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-piel-navy/40"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar en la lista"
              aria-label="Buscar en la lista"
              className={`${inputClass()} pl-10`}
            />
          </div>
        )}
      </div>

      {filtering && rows.length > 0 && (
        <p className="mt-4 text-sm text-piel-text/60">
          {visible.length === 0
            ? "No hay resultados."
            : `Mostrando ${visible.length} de ${rows.length}. Para cambiar el orden, quitá el filtro.`}
        </p>
      )}

      <Reorder.Group
        axis="y"
        values={visible.map((row) => row.id)}
        onReorder={(ids: string[]) =>
          setRows((current) => ids.map((id) => current.find((row) => row.id === id)!))
        }
        className="mt-5 grid grid-cols-1 gap-3"
      >
        {visible.map((row) => {
          const index = rows.indexOf(row);
          const title = display(fieldOf(schema.titleKey), row[schema.titleKey]);
          return (
            <RowShell
              key={row.id}
              id={row.id}
              title={title}
              summary={schema.summaryKeys
                ?.map((key) => display(fieldOf(key), row[key]))
                .filter(Boolean)
                .join(" · ")}
              badge={row.kind === "video" ? "Video" : undefined}
              thumb={
                imageField && (
                  <Thumb
                    src={row[imageField.key] || (collection === "prensa" ? pressCover({ kind: row.kind, href: row.href }) : undefined)}
                    trusted={!row[imageField.key]}
                    shape={imageField.shape ?? "square"}
                  />
                )
              }
              invalid={editor.hasProblems(row.id)}
              open={openId === row.id}
              onToggle={() => setOpenId(openId === row.id ? null : row.id)}
              index={index}
              total={rows.length}
              sortable={!filtering}
              onMove={(from, to) => setRows((current) => moveItem(current, from, to))}
              onRemove={() =>
                editor.removeWithUndo(`Se quitó ${title || "un registro"}`, (current) =>
                  current.filter((other) => other.id !== row.id)
                )
              }
            >
              <div className="grid gap-5 sm:grid-cols-2">
                {schema.fields.map((field) => (
                  <div key={field.key} className={field.wide ? "sm:col-span-2" : ""}>
                    <RowField
                      field={field}
                      value={row[field.key]}
                      error={editor.problemOf(row.id, field.key)}
                      onChange={(value) => update(row.id, field.key, value)}
                    />
                  </div>
                ))}
              </div>
            </RowShell>
          );
        })}
      </Reorder.Group>

      {rows.length === 0 && (
        <EmptyList>
          Todavía no hay {schema.noun.many}. Tocá <strong>{schema.addLabel}</strong> para empezar.
        </EmptyList>
      )}

      <SaveBar
        state={editor.state}
        error={editor.error}
        dirty={editor.dirty}
        summary={count}
        publicPath={schema.publicPath}
        undo={editor.undo}
        onUndo={editor.undoRemove}
        onDiscard={editor.discard}
        onSave={() => void save()}
      />
    </div>
  );
}

function RowField({
  field,
  value,
  error,
  onChange,
}: {
  field: FieldSchema;
  value: string | undefined;
  error?: string;
  onChange: (value: string | undefined) => void;
}) {
  if (field.type === "image") {
    return (
      <ImageField
        label={field.label}
        help={field.help}
        error={error}
        optional={field.optional}
        shape={field.shape}
        value={value}
        onChange={onChange}
      />
    );
  }

  const shared = {
    className: inputClass(Boolean(error)),
    "aria-invalid": Boolean(error),
    value: value ?? "",
    placeholder: field.placeholder,
  };

  return (
    <Field label={field.label} help={field.help} error={error} optional={field.optional}>
      {field.type === "textarea" ? (
        <textarea {...shared} rows={5} onChange={(event) => onChange(event.target.value)} />
      ) : field.type === "select" ? (
        <select
          className={shared.className}
          aria-invalid={shared["aria-invalid"]}
          value={value ?? field.options?.[0]?.value}
          onChange={(event) => onChange(event.target.value)}
        >
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          {...shared}
          type="text"
          inputMode={field.type === "url" ? "url" : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}
