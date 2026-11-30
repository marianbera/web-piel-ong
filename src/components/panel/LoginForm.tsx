"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, FieldNote, inputClass, primaryButton } from "@/components/panel/fields";

export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [visible, setVisible] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);
    setError(null);

    try {
      const response = await fetch("/api/panel/login", {
        method: "POST",
        body: new FormData(event.currentTarget),
      });

      if (response.ok) {
        router.replace("/panel");
        router.refresh();
        return;
      }

      const json = await response.json().catch(() => ({}));
      setError(json.error ?? "No se pudo ingresar. Probá de nuevo.");
    } catch {
      setError("No hay conexión. Probá de nuevo en un momento.");
    }
    setSending(false);
  };

  return (
    <form onSubmit={onSubmit} className="mt-8 grid gap-5">
      <Field label="Usuario">
        <input name="user" autoComplete="username" required className={inputClass(Boolean(error))} />
      </Field>

      <div className="relative">
        <Field label="Contraseña">
          <input
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
            className={`${inputClass(Boolean(error))} pr-20`}
          />
        </Field>
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-pressed={visible}
          className="absolute bottom-1.5 right-2 rounded-full px-3 py-1.5 text-xs font-semibold text-piel-navy/70 hover:text-piel-navy"
        >
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      </div>

      {error && (
        <div role="alert">
          <FieldNote error={error} />
        </div>
      )}

      <button type="submit" disabled={sending} className={`${primaryButton} w-full py-3`}>
        {sending ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
