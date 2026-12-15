import type { ReactNode } from "react";
import type { AmountOption, DonationFrequency, DurationOption } from "@/types/donation";

interface AmountSelectorProps {
  /** Montos fijos del aporte mensual; en la donación única son sugerencias. */
  options: AmountOption[];
  selected: number | null;
  onSelect: (value: number) => void;
  durations: DurationOption[];
  /** Duración elegida en meses; `null` = sin fecha de fin. */
  selectedMonths: number | null;
  onMonthsChange: (value: number | null) => void;
  frequency: DonationFrequency;
  onFrequencyChange: (value: DonationFrequency) => void;
  /** Muestra el selector "Por única vez / Todos los meses". Ver DONACION_UNICA_HABILITADA. */
  allowOneTime: boolean;
  /**
   * Rango del monto libre de la donación única. Sin rango, no se ofrece
   * "Otro monto". En el aporte mensual nunca se ofrece: sus montos son fijos.
   */
  customAmountRange?: { min: number; max: number };
  /** Si la persona eligió "Otro monto" en lugar de uno de la lista. */
  isCustom: boolean;
  /** Monto libre, solo dígitos. */
  customAmount: string;
  onCustomSelect: () => void;
  onCustomChange: (digits: string) => void;
  /** Correo para dar de baja el aporte mensual. Vacío = solo se menciona Mercado Pago. */
  bajaMensualEmail?: string;
}

const FREQUENCIES: { value: DonationFrequency; label: string; suffix: string }[] = [
  { value: "unica", label: "Por única vez", suffix: "aporte único" },
  { value: "mensual", label: "Todos los meses", suffix: "por mes" },
];

const pesos = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
});
const miles = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** Título de cada paso del formulario, con su número en un círculo. */
export function StepLabel({ n, children, htmlFor }: { n: number; children: ReactNode; htmlFor?: string }) {
  const Tag = htmlFor ? "label" : "span";
  return (
    <Tag htmlFor={htmlFor} className="mb-3 flex items-center gap-2.5 text-sm font-semibold text-piel-navy">
      <span
        aria-hidden
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-piel-navy/[0.07] text-xs font-bold text-piel-navy"
      >
        {n}
      </span>
      {children}
    </Tag>
  );
}

function Check() {
  return (
    <span
      aria-hidden
      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-piel-burgundy text-white shadow-md ring-2 ring-white"
    >
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

/** Tarjeta de monto: el número grande y, debajo, la modalidad (pedido de PIEL). */
function amountTile(isActive: boolean) {
  return `relative flex w-full flex-col items-center justify-center rounded-2xl border-2 px-2 py-3.5 text-center transition duration-200 ${
    isActive
      ? "border-piel-navy bg-piel-navy text-white shadow-[0_12px_28px_-14px_rgb(30_26_71/0.8)]"
      : "border-piel-navy/10 bg-white text-piel-navy hover:-translate-y-0.5 hover:border-piel-navy/40 hover:shadow-md"
  }`;
}

/** Botón de un control segmentado (modalidad y duración). */
function segment(isActive: boolean) {
  return `rounded-full px-3 py-2.5 text-sm font-semibold transition duration-200 ${
    isActive
      ? "bg-piel-navy text-white shadow-[0_6px_16px_-8px_rgb(30_26_71/0.7)]"
      : "text-piel-navy/70 hover:bg-white hover:text-piel-navy"
  }`;
}

const segmentTrack = "grid gap-1 rounded-full bg-piel-offwhite p-1 ring-1 ring-inset ring-piel-navy/[0.06]";

export default function AmountSelector({
  options,
  selected,
  onSelect,
  durations,
  selectedMonths,
  onMonthsChange,
  frequency,
  onFrequencyChange,
  allowOneTime,
  customAmountRange,
  isCustom,
  customAmount,
  onCustomSelect,
  onCustomChange,
  bajaMensualEmail,
}: AmountSelectorProps) {
  const suffix = FREQUENCIES.find((item) => item.value === frequency)!.suffix;
  const isMonthly = frequency === "mensual";
  const allowCustom = !isMonthly && Boolean(customAmountRange);
  const custom = Number(customAmount);
  const customValid =
    customAmountRange !== undefined &&
    customAmount !== "" &&
    custom >= customAmountRange.min &&
    custom <= customAmountRange.max;
  const oneTimeAmount = isCustom ? (customValid ? custom : null) : selected;

  let step = 0;

  return (
    <div className="flex flex-col gap-7">
      {allowOneTime && (
        <div>
          <StepLabel n={++step}>Elegí la modalidad</StepLabel>
          <div className={`${segmentTrack} grid-cols-2`}>
            {FREQUENCIES.map((item) => {
              const isActive = frequency === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => onFrequencyChange(item.value)}
                  aria-pressed={isActive}
                  className={segment(isActive)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <StepLabel n={++step}>{isMonthly ? "Elegí tu aporte mensual" : "Elegí un monto"}</StepLabel>
        <div className={`grid gap-3 ${allowCustom ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
          {options.map((option) => {
            const isActive = !(allowCustom && isCustom) && selected === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onSelect(option.value)}
                aria-pressed={isActive}
                aria-label={`${option.label} — ${suffix}`}
                className={amountTile(isActive)}
              >
                {isActive && <Check />}
                <span className="font-heading text-lg font-bold tabular-nums leading-none sm:text-xl">
                  {option.label}
                </span>
                {/* PIEL pidió que debajo de cada monto se aclare la modalidad. */}
                <span aria-hidden className={`mt-1.5 text-[0.7rem] ${isActive ? "text-white/70" : "text-piel-text/55"}`}>
                  {suffix}
                </span>
              </button>
            );
          })}
          {allowCustom && (
            <button
              type="button"
              onClick={onCustomSelect}
              aria-pressed={isCustom}
              aria-controls="donation-custom-amount"
              className={amountTile(isCustom)}
            >
              {isCustom && <Check />}
              <span className="text-sm font-bold leading-none">Otro monto</span>
              <span aria-hidden className={`mt-1.5 text-[0.7rem] ${isCustom ? "text-white/70" : "text-piel-text/55"}`}>
                el que elijas
              </span>
            </button>
          )}
        </div>

        {allowCustom && isCustom && customAmountRange && (
          <div className="animate-piel-fade mt-4">
            <label htmlFor="donation-custom-amount" className="block text-sm font-medium text-piel-text/80">
              ¿Cuánto querés donar?
            </label>
            <div className="relative mt-2">
              <span
                aria-hidden
                className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 font-heading text-2xl font-bold text-piel-navy/50"
              >
                $
              </span>
              <input
                id="donation-custom-amount"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                autoFocus
                placeholder={miles.format(customAmountRange.min * 5)}
                value={customAmount ? miles.format(Number(customAmount)) : ""}
                // Solo dígitos: los puntos de miles se agregan solos al mostrarlo.
                onChange={(e) => onCustomChange(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9))}
                aria-describedby="donation-custom-hint"
                aria-invalid={customAmount !== "" && !customValid}
                className="w-full rounded-2xl border-2 border-piel-navy/15 bg-piel-offwhite/60 py-3.5 pl-11 pr-4 font-heading text-2xl font-bold tabular-nums text-piel-navy transition placeholder:font-sans placeholder:text-lg placeholder:font-normal placeholder:text-piel-text/30 focus:border-piel-navy focus:bg-white focus:outline-none focus:ring-4 focus:ring-piel-blue-soft/30"
              />
            </div>
            <p
              id="donation-custom-hint"
              className={`mt-2 text-xs ${
                customAmount !== "" && !customValid ? "font-medium text-red-700" : "text-piel-text/60"
              }`}
            >
              Desde {pesos.format(customAmountRange.min)} hasta {pesos.format(customAmountRange.max)}.
            </p>
          </div>
        )}
      </div>

      {isMonthly && durations.length > 1 && (
        <div>
          <StepLabel n={++step}>¿Durante cuánto tiempo?</StepLabel>
          <div className={`${segmentTrack} grid-cols-3`}>
            {durations.map((duration) => {
              const isActive = selectedMonths === duration.months;
              return (
                <button
                  key={duration.label}
                  type="button"
                  onClick={() => onMonthsChange(duration.months)}
                  aria-pressed={isActive}
                  className={`${segment(isActive)} px-2 leading-tight`}
                >
                  {duration.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Resumen de lo que se va a cobrar: sobre todo en el mensual, que es un cobro
          automático, tiene que quedar claro. */}
      {(isMonthly ? selected !== null : oneTimeAmount !== null) && (
        <div
          aria-live="polite"
          className="flex gap-3 rounded-2xl bg-gradient-to-br from-piel-blue-soft/20 to-piel-cream/50 p-4 text-sm leading-relaxed text-piel-text/85 ring-1 ring-inset ring-piel-navy/[0.06]"
        >
          <span aria-hidden className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-piel-burgundy shadow-sm">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
              <path d="M12 20s-7.5-4.6-7.5-10.1A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z" />
            </svg>
          </span>
          {isMonthly && selected !== null ? (
            <p className="no-justify">
              Vas a aportar <strong className="text-piel-navy">{pesos.format(selected)} por mes</strong>
              {selectedMonths !== null ? (
                <>
                  {" "}durante <strong className="text-piel-navy">{selectedMonths} meses</strong> (
                  {pesos.format(selected * selectedMonths)} en total). Mercado Pago lo cobra
                  automáticamente cada mes y la suscripción termina sola.
                </>
              ) : (
                <>. Mercado Pago lo cobra automáticamente cada mes, hasta que lo des de baja.</>
              )}
            </p>
          ) : (
            oneTimeAmount !== null && (
              <p className="no-justify">
                Vas a donar <strong className="text-piel-navy">{pesos.format(oneTimeAmount)} por única vez</strong>. El
                pago se hace en Mercado Pago, y no hace falta tener cuenta.
              </p>
            )
          )}
        </div>
      )}

      {/* El aporte mensual es una suscripción de Mercado Pago: se autoriza y se
          cancela desde la cuenta de MP de quien dona. */}
      {isMonthly && (
        <p className="no-justify -mt-3 text-xs leading-relaxed text-piel-text/60">
          Para el aporte mensual vas a ingresar con tu cuenta de Mercado Pago. Podés darlo de baja
          cuando quieras desde esa cuenta
          {bajaMensualEmail ? (
            <>
              {" "}o escribiendo a{" "}
              <a
                href={`mailto:${bajaMensualEmail}`}
                className="font-semibold text-piel-navy underline underline-offset-2"
              >
                {bajaMensualEmail}
              </a>
            </>
          ) : null}
          .
        </p>
      )}
    </div>
  );
}
