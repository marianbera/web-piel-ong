"use client";

import { Reorder } from "framer-motion";
import { useState } from "react";
import {
  dangerIconButton,
  EmptyList,
  Field,
  iconButton,
  inputClass,
  outlineButton,
} from "@/components/panel/fields";
import ImageField from "@/components/panel/ImageField";
import RowShell, { Thumb } from "@/components/panel/RowShell";
import SaveBar from "@/components/panel/SaveBar";
import { moveItem, revealRow, useEditor } from "@/components/panel/useEditor";
import { ArrowUpIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { TEAM_SECTION } from "@/lib/admin/sections";
import type { AdminTeamGroup, AdminTeamMember } from "@/lib/admin/types";

/** Iniciales, igual que en la página de Equipo. */
function initials(name: string) {
  return name
    .replace(/^(Dr\.?|Dra\.?|Lic\.?)\s*/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/**
 * Editor del Equipo médico: las áreas y, dentro de cada una, los profesionales.
 * Es el contenido que más va a cambiar con el tiempo — entra y sale gente — así
 * que es el que más cómodo tiene que estar.
 */
export default function TeamEditor({ initial }: { initial: AdminTeamGroup[] }) {
  const editor = useEditor<AdminTeamGroup>("equipo", initial);
  const { rows: groups, setRows: setGroups } = editor;
  const [openId, setOpenId] = useState<string | null>(null);
  const [onlyMissing, setOnlyMissing] = useState(false);

  const members = groups.flatMap((group) => group.members);
  const missing = members.filter((member) => !member.photo).length;

  const patchGroup = (id: string, patch: Partial<AdminTeamGroup>) =>
    setGroups((current) =>
      current.map((group) => (group.id === id ? { ...group, ...patch } : group))
    );

  const patchMembers = (
    groupId: string,
    change: (members: AdminTeamMember[]) => AdminTeamMember[]
  ) =>
    setGroups((current) =>
      current.map((group) =>
        group.id === groupId ? { ...group, members: change(group.members) } : group
      )
    );

  const patchMember = (groupId: string, memberId: string, patch: Partial<AdminTeamMember>) =>
    patchMembers(groupId, (list) =>
      list.map((member) => (member.id === memberId ? { ...member, ...patch } : member))
    );

  /** Pasa a un profesional al final de otra área. */
  const changeGroup = (member: AdminTeamMember, toId: string) =>
    setGroups((current) =>
      current.map((group) => {
        const rest = group.members.filter((other) => other.id !== member.id);
        return { ...group, members: group.id === toId ? [...rest, member] : rest };
      })
    );

  const addMember = (groupId: string) => {
    const id = crypto.randomUUID();
    patchMembers(groupId, (list) => [...list, { id, name: "", role: "" }]);
    setOnlyMissing(false);
    setOpenId(id);
    revealRow(id);
  };

  const addGroup = () => {
    const id = crypto.randomUUID();
    setGroups((current) => [...current, { id, title: "", description: "", members: [] }]);
    setOnlyMissing(false);
    revealRow(id);
  };

  const save = async () => {
    const problem = await editor.save();
    if (!problem?.id) return;
    setOnlyMissing(false);
    setOpenId(problem.id);
    revealRow(problem.id);
  };

  return (
    <div>
      {missing > 0 && (
        <button
          type="button"
          aria-pressed={onlyMissing}
          onClick={() => setOnlyMissing((value) => !value)}
          className={`mb-6 rounded-full px-5 py-2 text-sm font-semibold transition ${
            onlyMissing
              ? "bg-piel-navy text-white"
              : "bg-piel-blue-soft/30 text-piel-navy hover:bg-piel-blue-soft/50"
          }`}
        >
          {onlyMissing
            ? "Ver a todo el equipo"
            : `${missing === 1 ? "Falta 1 foto" : `Faltan ${missing} fotos`} · ver cuáles`}
        </button>
      )}

      <div className="grid gap-10">
        {groups.map((group, groupIndex) => {
          const visible = onlyMissing
            ? group.members.filter((member) => !member.photo)
            : group.members;
          if (onlyMissing && visible.length === 0) return null;
          const groupError = editor.problemOf(group.id, "title");

          return (
            <section key={group.id} id={`registro-${group.id}`} className="scroll-mt-24">
              <div className="grid gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-piel-navy/5 sm:grid-cols-[1fr_1.6fr_auto] sm:items-start">
                <Field label="Área" error={groupError}>
                  <input
                    className={`${inputClass(Boolean(groupError))} font-semibold`}
                    aria-invalid={Boolean(groupError)}
                    value={group.title}
                    placeholder="Nombre del área"
                    onChange={(event) => patchGroup(group.id, { title: event.target.value })}
                  />
                </Field>
                <Field label="Descripción" optional>
                  <input
                    className={inputClass()}
                    value={group.description}
                    placeholder="Qué hace este equipo"
                    onChange={(event) => patchGroup(group.id, { description: event.target.value })}
                  />
                </Field>
                <div className="flex items-center justify-end sm:pt-7">
                  <button
                    type="button"
                    className={iconButton}
                    disabled={groupIndex === 0}
                    onClick={() =>
                      setGroups((current) => moveItem(current, groupIndex, groupIndex - 1))
                    }
                    aria-label={`Subir el área ${group.title}`}
                    title="Subir el área"
                  >
                    <ArrowUpIcon aria-hidden className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    disabled={groupIndex === groups.length - 1}
                    onClick={() =>
                      setGroups((current) => moveItem(current, groupIndex, groupIndex + 1))
                    }
                    aria-label={`Bajar el área ${group.title}`}
                    title="Bajar el área"
                  >
                    <ArrowUpIcon aria-hidden className="h-4 w-4 rotate-180" />
                  </button>
                  <button
                    type="button"
                    className={dangerIconButton}
                    onClick={() =>
                      editor.removeWithUndo(
                        `Se quitó ${group.title || "el área"} (${group.members.length} profesionales)`,
                        (current) => current.filter((other) => other.id !== group.id)
                      )
                    }
                    aria-label={`Quitar el área ${group.title}`}
                    title="Quitar el área"
                  >
                    <TrashIcon aria-hidden className="h-[1.1rem] w-[1.1rem]" />
                  </button>
                </div>
              </div>

              <Reorder.Group
                axis="y"
                values={visible.map((member) => member.id)}
                onReorder={(ids: string[]) =>
                  patchMembers(group.id, (list) =>
                    ids.map((id) => list.find((member) => member.id === id)!)
                  )
                }
                className="mt-3 grid grid-cols-1 gap-3 sm:ml-6"
              >
                {visible.map((member) => (
                  <RowShell
                    key={member.id}
                    id={member.id}
                    title={member.name}
                    summary={member.role}
                    badge={member.photo ? undefined : "Sin foto"}
                    thumb={
                      <Thumb src={member.photo} shape="circle" fallback={initials(member.name) || "?"} />
                    }
                    invalid={editor.hasProblems(member.id)}
                    open={openId === member.id}
                    onToggle={() => setOpenId(openId === member.id ? null : member.id)}
                    index={group.members.indexOf(member)}
                    total={group.members.length}
                    sortable={!onlyMissing}
                    onMove={(from, to) =>
                      patchMembers(group.id, (list) => moveItem(list, from, to))
                    }
                    onRemove={() =>
                      editor.removeWithUndo(
                        `Se quitó a ${member.name || "un profesional"}`,
                        (current) =>
                          current.map((other) =>
                            other.id === group.id
                              ? {
                                  ...other,
                                  members: other.members.filter((item) => item.id !== member.id),
                                }
                              : other
                          )
                      )
                    }
                  >
                    <div className="grid gap-5 sm:grid-cols-2">
                      <Field label="Nombre" error={editor.problemOf(member.id, "name")}>
                        <input
                          className={inputClass(Boolean(editor.problemOf(member.id, "name")))}
                          aria-invalid={Boolean(editor.problemOf(member.id, "name"))}
                          value={member.name}
                          placeholder="Apellido Nombre"
                          onChange={(event) =>
                            patchMember(group.id, member.id, { name: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Especialidad" error={editor.problemOf(member.id, "role")}>
                        <input
                          className={inputClass(Boolean(editor.problemOf(member.id, "role")))}
                          aria-invalid={Boolean(editor.problemOf(member.id, "role"))}
                          value={member.role}
                          placeholder="Pediatría, Fonoaudiología…"
                          onChange={(event) =>
                            patchMember(group.id, member.id, { role: event.target.value })
                          }
                        />
                      </Field>
                      <div className="sm:col-span-2">
                        <ImageField
                          label="Foto"
                          optional
                          shape="circle"
                          help="Se muestra en un círculo: mejor una foto de frente, con la cara centrada. Sin foto se ven las iniciales."
                          error={editor.problemOf(member.id, "photo")}
                          value={member.photo}
                          onChange={(photo) => patchMember(group.id, member.id, { photo })}
                        />
                      </div>
                      {groups.length > 1 && (
                        <Field label="Área">
                          <select
                            className={inputClass()}
                            value={group.id}
                            onChange={(event) => changeGroup(member, event.target.value)}
                          >
                            {groups.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.title || "Área sin nombre"}
                              </option>
                            ))}
                          </select>
                        </Field>
                      )}
                    </div>
                  </RowShell>
                ))}
              </Reorder.Group>

              {!onlyMissing && (
                <button
                  type="button"
                  onClick={() => addMember(group.id)}
                  className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-piel-navy transition hover:bg-piel-blue-soft/25 sm:ml-6"
                >
                  <PlusIcon aria-hidden className="h-4 w-4" />
                  Agregar profesional{group.title ? ` a ${group.title}` : ""}
                </button>
              )}
            </section>
          );
        })}
      </div>

      {groups.length === 0 && <EmptyList>Todavía no hay áreas. Agregá la primera.</EmptyList>}

      {!onlyMissing && (
        <button type="button" onClick={addGroup} className={`mt-8 ${outlineButton}`}>
          <PlusIcon aria-hidden className="h-4 w-4" />
          Agregar un área
        </button>
      )}

      <SaveBar
        state={editor.state}
        error={editor.error}
        dirty={editor.dirty}
        summary={`${members.length} ${members.length === 1 ? "profesional" : "profesionales"} en ${
          groups.length
        } ${groups.length === 1 ? "área" : "áreas"}`}
        publicPath={TEAM_SECTION.publicPath!}
        undo={editor.undo}
        onUndo={editor.undoRemove}
        onDiscard={editor.discard}
        onSave={() => void save()}
      />
    </div>
  );
}
