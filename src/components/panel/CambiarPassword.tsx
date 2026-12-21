"use client";

import { useState } from "react";
import { cardClass, inputClass, labelClass, primaryButton } from "@/components/panel/ui";

type Estado = "idle" | "saving" | "saved" | "error";

/**
 * Formulario de cambio de contraseña. Pide la actual (por si el panel quedó
 * abierto en una computadora compartida) y la nueva dos veces.
 */
export default function CambiarPassword({
  usuario,
  minLength,
  habilitado,
  estadoActual,
}: {
  usuario: string;
  minLength: number;
  /** false si no hay base de datos donde guardarla. */
  habilitado: boolean;
  /** Texto con de dónde sale la contraseña vigente. */
  estadoActual: string;
}) {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [repetida, setRepetida] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [estado, setEstado] = useState<Estado>("idle");
  const [error, setError] = useState<string | null>(null);

  const corta = nueva.length > 0 && nueva.length < minLength;
  const distintas = repetida.length > 0 && nueva !== repetida;
  const listo = habilitado && actual && nueva.length >= minLength && nueva === repetida;

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!listo) return;
    setEstado("saving");
    setError(null);

    const response = await fetch("/api/panel/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actual, nueva }),
    }).catch(() => null);

    if (response?.ok) {
      setActual("");
      setNueva("");
      setRepetida("");
      setEstado("saved");
      return;
    }

    const json = await response?.json().catch(() => ({}));
    setError(json?.error ?? "No se pudo cambiar la contraseña.");
    setEstado("error");
  };

  const tipo = mostrar ? "text" : "password";

  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold text-piel-navy">Contraseña</h2>
      <p className="mt-1 max-w-2xl text-sm text-piel-text/65">{estadoActual}</p>

      {!habilitado ? (
        <p className="mt-5 rounded-2xl bg-piel-burgundy/8 px-4 py-3 text-sm text-piel-burgundy">
          Falta conectar la base de datos (DATABASE_URL): mientras tanto la contraseña se cambia desde las
          variables del App Service.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 grid max-w-md gap-4">
          {/* El usuario va oculto para que el gestor de contraseñas del navegador sepa de qué cuenta es. */}
          <input type="text" name="username" autoComplete="username" value={usuario} readOnly hidden />

          <label className="block">
            <span className={labelClass}>Contraseña actual</span>
            <input
              type={tipo}
              autoComplete="current-password"
              required
              value={actual}
              onChange={(e) => setActual(e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Contraseña nueva</span>
            <input
              type={tipo}
              autoComplete="new-password"
              required
              minLength={minLength}
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              aria-describedby="password-ayuda"
              className={inputClass}
            />
            <span id="password-ayuda" className={`mt-1.5 block text-xs ${corta ? "text-piel-burgundy" : "text-piel-text/55"}`}>
              Al menos {minLength} caracteres. Una frase de varias palabras es fácil de recordar y difícil de adivinar.
            </span>
          </label>

          <label className="block">
            <span className={labelClass}>Repetir la contraseña nueva</span>
            <input
              type={tipo}
              autoComplete="new-password"
              required
              value={repetida}
              onChange={(e) => setRepetida(e.target.value)}
              className={inputClass}
            />
            {distintas && <span className="mt-1.5 block text-xs text-piel-burgundy">No coincide con la nueva.</span>}
          </label>

          <label className="flex items-center gap-2 text-sm text-piel-text/75">
            <input type="checkbox" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} className="h-4 w-4 accent-piel-navy" />
            Mostrar las contraseñas
          </label>

          {error && (
            <p role="alert" className="text-sm font-medium text-piel-burgundy">
              {error}
            </p>
          )}
          {estado === "saved" && (
            <p role="status" className="text-sm font-medium text-emerald-700">
              Listo: la contraseña cambió. La próxima vez que entres, usá la nueva.
            </p>
          )}

          <div>
            <button type="submit" disabled={!listo || estado === "saving"} className={primaryButton}>
              {estado === "saving" ? "Guardando…" : "Cambiar contraseña"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
