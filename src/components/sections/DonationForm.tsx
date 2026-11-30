"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import AmountSelector from "@/components/sections/AmountSelector";
import { HandHeartIcon, ShieldIcon } from "@/components/ui/icons";
import type {
  AmountOption,
  DonationFrequency,
  DonationType,
  DurationOption,
} from "@/types/donation";

/** `redirecting`: Mercado Pago ya respondió y el navegador está yendo para allá. */
type Status = "idle" | "loading" | "redirecting" | "error";

/** El servidor corta a Mercado Pago a los 5 s; esto cubre además una conexión colgada. */
const TIMEOUT_MS = 20_000;

interface DonationFormProps {
  amountOptions: AmountOption[];
  durationOptions: DurationOption[];
  /** Si es `false`, todo es mensual y no se muestra el selector de modalidad. */
  allowOneTime: boolean;
  type: DonationType;
  submitLabel: string;
  bajaMensualEmail?: string;
}

const inputClass =
  "mt-2 w-full rounded-full border border-piel-navy/20 bg-white px-5 py-3 text-sm text-piel-text transition focus:border-piel-navy focus:outline-none focus:ring-2 focus:ring-piel-navy disabled:opacity-60";

export default function DonationForm({
  amountOptions,
  durationOptions,
  allowOneTime,
  type,
  submitLabel,
  bajaMensualEmail,
}: DonationFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedAmount, setSelectedAmount] = useState<number | null>(amountOptions[0]?.value ?? null);
  const [months, setMonths] = useState<number | null>(durationOptions[0]?.months ?? null);
  const [frequency, setFrequency] = useState<DonationFrequency>("mensual");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const errorRef = useRef<HTMLDivElement>(null);

  const busy = status === "loading" || status === "redirecting";

  // Si la persona vuelve de Mercado Pago con "Atrás", el navegador restaura la página
  // tal como quedó: sin esto, el botón seguiría bloqueado en "Te llevamos a…".
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setStatus("idle");
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  useEffect(() => {
    if (status === "error") errorRef.current?.focus();
  }, [status]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    if (!selectedAmount) {
      setErrorMessage("Elegí un monto para continuar.");
      setStatus("error");
      return;
    }

    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch("/api/donations/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        body: JSON.stringify({
          name,
          email,
          amount: selectedAmount,
          frequency,
          // La duración solo aplica al aporte mensual.
          months: frequency === "mensual" ? months : null,
          type,
          origin: window.location.pathname,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error ?? "No pudimos abrir el pago. Probá de nuevo en unos minutos.");
      }

      // A partir de acá el pago sigue en Mercado Pago. El estado final lo
      // confirma el webhook, no este redirect.
      setStatus("redirecting");
      window.location.assign(data.checkoutUrl);
    } catch (err) {
      setErrorMessage(
        err instanceof DOMException && err.name === "TimeoutError"
          ? "Está tardando más de lo normal. No se te cobró nada: probá de nuevo."
          : err instanceof TypeError
            ? "Parece que no hay conexión. No se te cobró nada: revisala y probá de nuevo."
            : err instanceof Error
              ? err.message
              : "Ocurrió un error. Probá de nuevo."
      );
      setStatus("error");
    }
  }

  return (
    <form
      id="online"
      onSubmit={handleSubmit}
      aria-busy={busy}
      className="flex max-w-2xl scroll-mt-28 flex-col gap-8 rounded-[2rem] bg-white p-6 shadow-sm ring-1 ring-piel-navy/10 sm:rounded-[2.5rem] sm:p-10"
    >
      <fieldset disabled={busy} className="contents">
        <AmountSelector
          options={amountOptions}
          selected={selectedAmount}
          onSelect={setSelectedAmount}
          durations={durationOptions}
          selectedMonths={months}
          onMonthsChange={setMonths}
          frequency={frequency}
          onFrequencyChange={setFrequency}
          allowOneTime={allowOneTime}
          bajaMensualEmail={bajaMensualEmail}
        />

        <div className="grid gap-5 border-t border-piel-navy/10 pt-8 sm:grid-cols-2">
          <div>
            <label htmlFor="donor-name" className="block text-sm font-semibold text-piel-text">
              Nombre completo
            </label>
            <input
              id="donor-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="donor-email" className="block text-sm font-semibold text-piel-text">
              Email
            </label>
            <input
              id="donor-email"
              type="email"
              required
              autoComplete="email"
              aria-describedby={frequency === "mensual" ? "donor-email-help" : undefined}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
            {frequency === "mensual" && (
              <p id="donor-email-help" className="no-justify mt-2 text-xs text-piel-text/65">
                El mismo de tu cuenta de Mercado Pago.
              </p>
            )}
          </div>
        </div>
      </fieldset>

      <div>
        {status === "error" && (
          <div
            ref={errorRef}
            role="alert"
            tabIndex={-1}
            className="mb-5 rounded-2xl bg-piel-burgundy/10 px-5 py-4 text-sm font-medium text-piel-burgundy outline-none"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-secondary px-8 py-3.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-progress disabled:opacity-70 sm:w-auto"
        >
          {busy ? (
            <span
              aria-hidden
              className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
            />
          ) : (
            <HandHeartIcon aria-hidden className="h-5 w-5" />
          )}
          <span aria-live="polite">
            {status === "loading"
              ? "Preparando tu aporte…"
              : status === "redirecting"
                ? "Te llevamos a Mercado Pago…"
                : submitLabel}
          </span>
        </button>

        <p className="no-justify mt-4 flex items-center gap-2 text-xs text-piel-text/65">
          <ShieldIcon aria-hidden className="h-4 w-4 shrink-0 text-piel-blue" />
          El pago se hace en Mercado Pago. PIEL nunca ve los datos de tu tarjeta.
        </p>
      </div>
    </form>
  );
}
