"use client";

import { useState, type FormEvent } from "react";
import AmountSelector from "@/components/sections/AmountSelector";
import type {
  AmountOption,
  DonationFrequency,
  DonationType,
  DurationOption,
} from "@/types/donation";

type Status = "idle" | "loading" | "error";

interface DonationFormProps {
  amountOptions: AmountOption[];
  durationOptions: DurationOption[];
  /** Si es `false`, todo es mensual y no se muestra el selector de modalidad. */
  allowOneTime: boolean;
  /** Rango del monto libre de la donación única. Sin rango, solo los montos de la lista. */
  customAmountRange?: { min: number; max: number };
  type: DonationType;
  submitLabel: string;
  bajaMensualEmail?: string;
}

export default function DonationForm({
  amountOptions,
  durationOptions,
  allowOneTime,
  customAmountRange,
  type,
  submitLabel,
  bajaMensualEmail,
}: DonationFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedAmount, setSelectedAmount] = useState<number | null>(amountOptions[0]?.value ?? null);
  const [months, setMonths] = useState<number | null>(durationOptions[0]?.months ?? null);
  const [frequency, setFrequency] = useState<DonationFrequency>("mensual");
  // "Otro monto" solo existe en la donación única: el mensual tiene montos fijos.
  const [isCustom, setIsCustom] = useState(false);
  const [customAmount, setCustomAmount] = useState("");
  const usingCustom = isCustom && frequency === "unica" && Boolean(customAmountRange);
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const amount = usingCustom ? Number(customAmount) : selectedAmount;
    if (!amount) {
      setErrorMessage(usingCustom ? "Escribí cuánto querés donar." : "Elegí un monto.");
      setStatus("error");
      return;
    }
    if (usingCustom && customAmountRange && (amount < customAmountRange.min || amount > customAmountRange.max)) {
      const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
      setErrorMessage(
        `El monto tiene que estar entre ${pesos.format(customAmountRange.min)} y ${pesos.format(customAmountRange.max)}.`
      );
      setStatus("error");
      return;
    }

    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch("/api/donations/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          amount,
          frequency,
          // La duración solo aplica al aporte mensual.
          months: frequency === "mensual" ? months : null,
          type,
          origin: typeof window !== "undefined" ? window.location.pathname : "",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.checkoutUrl) {
        throw new Error(data.error ?? "No se pudo procesar la donación.");
      }

      // A partir de acá el pago sigue en Mercado Pago. El estado final lo
      // confirma el webhook, no este redirect.
      window.location.href = data.checkoutUrl;
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Ocurrió un error. Intentá de nuevo."
      );
      setStatus("error");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-10 flex max-w-xl flex-col gap-6">
      <AmountSelector
        options={amountOptions}
        selected={selectedAmount}
        onSelect={(value) => {
          setSelectedAmount(value);
          setIsCustom(false);
        }}
        durations={durationOptions}
        selectedMonths={months}
        onMonthsChange={setMonths}
        frequency={frequency}
        onFrequencyChange={setFrequency}
        allowOneTime={allowOneTime}
        customAmountRange={customAmountRange}
        isCustom={usingCustom}
        customAmount={customAmount}
        onCustomSelect={() => setIsCustom(true)}
        onCustomChange={setCustomAmount}
        bajaMensualEmail={bajaMensualEmail}
      />

      <div>
        <label htmlFor="donor-name" className="block text-sm font-semibold text-piel-text">
          Nombre completo
        </label>
        <input
          id="donor-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-2 w-full rounded-full border border-piel-navy/20 px-4 py-2 text-sm text-piel-text focus:outline-none focus:ring-2 focus:ring-piel-navy"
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 w-full rounded-full border border-piel-navy/20 px-4 py-2 text-sm text-piel-text focus:outline-none focus:ring-2 focus:ring-piel-navy"
        />
      </div>

      {status === "error" && <p className="text-sm font-medium text-red-700">{errorMessage}</p>}

      <button
        type="submit"
        disabled={status === "loading"}
        className="self-start rounded-full bg-secondary px-8 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
      >
        {status === "loading" ? "Procesando..." : submitLabel}
      </button>
    </form>
  );
}
