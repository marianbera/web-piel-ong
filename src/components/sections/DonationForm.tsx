"use client";

import { useState, type FormEvent } from "react";
import AmountSelector, { StepLabel } from "@/components/sections/AmountSelector";
import { HeartIcon } from "@/components/ui/icons";
import type {
  AmountOption,
  DonationFrequency,
  DonationType,
  DurationOption,
} from "@/types/donation";

type Status = "idle" | "loading" | "error";

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

const inputClass =
  "mt-2 w-full rounded-2xl border border-piel-navy/15 bg-piel-offwhite/60 px-4 py-3 text-sm text-piel-text transition placeholder:text-piel-text/35 focus:border-piel-navy focus:bg-white focus:outline-none focus:ring-4 focus:ring-piel-blue-soft/30";

interface DonationFormProps {
  /** Montos fijos del aporte mensual. */
  amountOptions: AmountOption[];
  /** Montos sugeridos de la donación única. Sin ellos, se usan los del mensual. */
  oneTimeAmountOptions?: AmountOption[];
  durationOptions: DurationOption[];
  /** Si es `false`, todo es mensual y no se muestra el selector de modalidad. */
  allowOneTime: boolean;
  /** Rango del monto libre de la donación única. Sin rango, solo los montos de la lista. */
  customAmountRange?: { min: number; max: number };
  type: DonationType;
  submitLabel: string;
}

export default function DonationForm({
  amountOptions,
  oneTimeAmountOptions = amountOptions,
  durationOptions,
  allowOneTime,
  customAmountRange,
  type,
  submitLabel,
}: DonationFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedAmount, setSelectedAmount] = useState<number | null>(amountOptions[0]?.value ?? null);
  const [months, setMonths] = useState<number | null>(durationOptions[0]?.months ?? null);
  const [frequency, setFrequency] = useState<DonationFrequency>("mensual");
  const optionsFor = (value: DonationFrequency) => (value === "mensual" ? amountOptions : oneTimeAmountOptions);
  // Al cambiar de modalidad, si el monto elegido no está en la otra lista, se
  // elige el primero de esa lista.
  const changeFrequency = (value: DonationFrequency) => {
    setFrequency(value);
    const options = optionsFor(value);
    if (!options.some((option) => option.value === selectedAmount)) {
      setSelectedAmount(options[0]?.value ?? null);
    }
  };
  // "Otro monto" solo existe en la donación única: el mensual tiene montos fijos.
  const [isCustom, setIsCustom] = useState(false);
  const [customAmount, setCustomAmount] = useState("");
  const usingCustom = isCustom && frequency === "unica" && Boolean(customAmountRange);
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  // Monto que se muestra en el botón. El número del paso "Tus datos" sigue a los
  // pasos del selector: modalidad (si hay), monto y duración (solo en el mensual,
  // y solo si hay más de una para elegir).
  const buttonAmount = usingCustom ? Number(customAmount) || null : selectedAmount;
  const showDuration = frequency === "mensual" && durationOptions.length > 1;
  const dataStep = (allowOneTime ? 1 : 0) + 1 + (showDuration ? 1 : 0) + 1;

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
    <form onSubmit={handleSubmit} className="flex flex-col gap-7">
      <AmountSelector
        options={optionsFor(frequency)}
        selected={selectedAmount}
        onSelect={(value) => {
          setSelectedAmount(value);
          setIsCustom(false);
        }}
        durations={durationOptions}
        selectedMonths={months}
        onMonthsChange={setMonths}
        frequency={frequency}
        onFrequencyChange={changeFrequency}
        allowOneTime={allowOneTime}
        customAmountRange={customAmountRange}
        isCustom={usingCustom}
        customAmount={customAmount}
        onCustomSelect={() => setIsCustom(true)}
        onCustomChange={setCustomAmount}
      />

      <div className="border-t border-piel-navy/[0.07] pt-6">
        <StepLabel n={dataStep}>Tus datos</StepLabel>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="donor-name" className="block text-xs font-medium text-piel-text/70">
              Nombre completo
            </label>
            <input
              id="donor-name"
              type="text"
              required
              autoComplete="name"
              placeholder="Como figura en tu documento"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="donor-email" className="block text-xs font-medium text-piel-text/70">
              Email
            </label>
            <input
              id="donor-email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              placeholder="nombre@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {status === "error" && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-inset ring-red-200">
          {errorMessage}
        </p>
      )}

      <div>
        <button
          type="submit"
          disabled={status === "loading"}
          className="group flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-secondary px-5 py-4 text-[0.95rem] sm:gap-2.5 sm:px-8 sm:text-base font-semibold text-white shadow-[0_14px_30px_-14px_rgb(138_31_62/0.9)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-14px_rgb(138_31_62/0.9)] disabled:translate-y-0 disabled:opacity-60"
        >
          {status === "loading" ? (
            <>
              <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              Procesando…
            </>
          ) : (
            <>
              <HeartIcon aria-hidden className="h-5 w-5 transition group-hover:scale-110" />
              {submitLabel}
              {buttonAmount ? (
                <span className="font-normal text-white/80">
                  · {pesos.format(buttonAmount)}
                  {frequency === "mensual" ? "/mes" : ""}
                </span>
              ) : null}
            </>
          )}
        </button>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-piel-text/55">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="5" y="11" width="14" height="9" rx="2" />
            <path strokeLinecap="round" d="M8 11V8a4 4 0 018 0v3" />
          </svg>
          Pago seguro a través de Mercado Pago
        </p>
      </div>
    </form>
  );
}
