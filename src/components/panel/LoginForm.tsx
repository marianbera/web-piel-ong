"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { inputClass, labelClass, primaryButton } from "@/components/panel/ui";


export default function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);
    setError(null);

    const response = await fetch("/api/panel/login", {
      method: "POST",
      body: new FormData(event.currentTarget),
    });

    if (response.ok) {
      router.replace("/panel/donaciones");
      router.refresh();
      return;
    }

    const json = await response.json().catch(() => ({}));
    setError(json.error ?? "No se pudo ingresar.");
    setSending(false);
  };

  return (
    <form onSubmit={onSubmit} className="mt-6 grid gap-4">
      <label className="block">
        <span className={labelClass}>Usuario</span>
        <input name="user" autoComplete="username" required className={inputClass} />
      </label>

      <label className="block">
        <span className={labelClass}>Contraseña</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </label>

      {error && (
        <p role="alert" className="text-sm font-medium text-piel-burgundy">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className={`mt-2 w-full ${primaryButton}`}
      >
        {sending ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
