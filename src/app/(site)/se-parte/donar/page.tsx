import type { ComponentType, SVGProps } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import PageBody from "@/components/ui/PageBody";
import DonationForm from "@/components/sections/DonationForm";
import TextImageSplit from "@/components/sections/TextImageSplit";
import Reveal from "@/components/ui/Reveal";
import RichText from "@/components/ui/RichText";
import CopyButton from "@/components/ui/CopyButton";
import {
  HandHeartIcon,
  HeartIcon,
  HospitalIcon,
  ShieldIcon,
  StethoscopeIcon,
} from "@/components/ui/icons";
import {
  bajaAporteMensualEmail,
  datosBancarios,
  DONACION_UNICA_HABILITADA,
  donarContent,
  MONTO_UNICO_MAXIMO,
  MONTO_UNICO_MINIMO,
} from "@/lib/content/donar";
import { isMercadoPagoConfigured } from "@/lib/donaciones/mercadopago";

export const metadata: Metadata = {
  title: donarContent.header.title,
  description: donarContent.header.subtitle,
};

// Lee si Mercado Pago está habilitado, así que se arma en cada visita.
export const dynamic = "force-dynamic";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/** A qué se destina lo que se dona. Sale del texto de la fuente 1.4 (lib/content/donar). */
const DESTINOS: { icon: Icon; title: string; text: string }[] = [
  { icon: StethoscopeIcon, title: "Consultas y seguimiento", text: "Controles con el equipo interdisciplinario, desde el nacimiento." },
  { icon: HospitalIcon, title: "Cirugías y tratamientos", text: "Tratamientos especializados para niños que no podrían acceder de otra forma." },
  { icon: HandHeartIcon, title: "Acompañamiento a las familias", text: "Contención, orientación y esperanza en cada etapa." },
];

export default function DonarPage() {
  const { header, intro, paragraphs, image, amountOptions, durationOptions } = donarContent;
  const pagoOnlineActivo = isMercadoPagoConfigured();

  // Solo se muestran los datos bancarios que ya estén cargados. CBU y alias son
  // los que la gente copia: van destacados y con botón de copiar.
  const destacados = [
    { label: "Alias", value: datosBancarios.alias },
    { label: "CBU", value: datosBancarios.cbu },
  ].filter((row) => row.value);
  const bankRows = [
    { label: "Titular", value: datosBancarios.titular },
    { label: "Banco", value: datosBancarios.banco },
    { label: "Cuenta", value: datosBancarios.cuenta },
    { label: "CUIT", value: datosBancarios.cuit },
  ].filter((row) => row.value);
  const hayTransferencia = destacados.length + bankRows.length > 1;

  return (
    <>
      <PageHeader {...header} />

      {/* Los montos arriba de todo: PIEL pidió verlos sin scrollear. En mobile el
          orden es intro → formulario → destinos; en escritorio, el formulario a la
          derecha ocupando las dos filas. */}
      <PageBody tone="offwhite" intensity="subtle" padding="none">
        <div className="grid gap-8 py-8 sm:gap-10 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-10 lg:py-20">
          <Reveal className="lg:col-start-1 lg:row-start-1 lg:pt-4">
            <p className="hidden text-xs font-semibold uppercase tracking-[0.2em] text-piel-burgundy lg:block">Sumate</p>
            <h2 className="mt-3 hidden text-3xl font-bold leading-tight text-piel-navy sm:text-4xl lg:block lg:text-[2.75rem]">
              Tu aporte se transforma en tratamiento
            </h2>
            <span aria-hidden className="accent-bar-h mt-5 hidden h-1 w-16 rounded-full lg:block" />
            <p className="max-w-xl text-base text-piel-text/80 sm:text-lg lg:mt-6">
              <RichText text={intro} />
            </p>
          </Reveal>

          <Reveal delay={100} className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div id="online" className="scroll-mt-28 lg:sticky lg:top-28">
              {pagoOnlineActivo ? (
                <div className="overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_70px_-30px_rgb(30_26_71/0.45)] ring-1 ring-piel-navy/5">
                  <div className="bg-piel-gradient-navy relative overflow-hidden px-6 py-6 text-white sm:px-8">
                    <span aria-hidden className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
                    <span aria-hidden className="absolute -bottom-16 right-16 h-28 w-28 rounded-full bg-piel-blue-soft/15" />
                    <div className="relative flex items-center gap-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-inset ring-white/25">
                        <HeartIcon aria-hidden className="h-6 w-6" />
                      </span>
                      <div>
                        <p className="font-heading text-2xl font-bold leading-tight">Doná online</p>
                        <p className="text-sm text-white/70">En menos de un minuto, con Mercado Pago.</p>
                      </div>
                    </div>
                  </div>
                  <div className="p-5 sm:p-8">
                    {/* TODO(PIEL): falta definir el correo para dar de baja el aporte mensual
                        (`bajaAporteMensualEmail` en lib/content/donar.ts). Mientras tanto el
                        aviso solo menciona la baja desde la cuenta de Mercado Pago. */}
                    <DonationForm
                      amountOptions={amountOptions}
                      durationOptions={durationOptions}
                      allowOneTime={DONACION_UNICA_HABILITADA}
                      customAmountRange={{ min: MONTO_UNICO_MINIMO, max: MONTO_UNICO_MAXIMO }}
                      type="individual"
                      submitLabel="Donar ahora"
                      bajaMensualEmail={bajaAporteMensualEmail || undefined}
                    />
                  </div>
                </div>
              ) : (
                /* TODO(PIEL): faltan las credenciales de Mercado Pago. Mientras tanto no se
                   muestra un formulario que no puede cobrar — ver MERCADOPAGO-PIEL.md. */
                <div className="rounded-[2rem] bg-white p-8 shadow-[0_30px_70px_-30px_rgb(30_26_71/0.45)] ring-1 ring-piel-navy/5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-piel-navy/[0.06] text-piel-burgundy">
                    <HeartIcon aria-hidden className="h-6 w-6" />
                  </span>
                  <p className="mt-5 text-lg font-semibold text-piel-navy">
                    Estamos terminando de habilitar la donación online.
                  </p>
                  <p className="mt-3 text-piel-text/75">
                    Mientras tanto podés colaborar por transferencia bancaria, o escribirnos y te
                    ayudamos a hacerlo.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {hayTransferencia && (
                      <a
                        href="#transferencia"
                        className="rounded-full bg-secondary px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                      >
                        Ver datos bancarios
                      </a>
                    )}
                    <Link
                      href="/contacto"
                      className="rounded-full border-2 border-piel-navy px-6 py-2.5 text-sm font-semibold text-piel-navy transition hover:bg-piel-navy hover:text-white"
                    >
                      Escribinos
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </Reveal>

          <div className="lg:col-start-1 lg:row-start-2">
            <Reveal delay={150}>
              <p className="text-sm font-semibold text-piel-navy">A dónde va tu donación</p>
            </Reveal>
            <ul className="mt-4 grid gap-3">
              {DESTINOS.map((item, i) => (
                <li key={item.title}>
                <Reveal delay={200 + i * 80}>
                  <div className="flex items-start gap-4 rounded-3xl bg-white/80 p-4 ring-1 ring-piel-navy/5 sm:p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-piel-blue-soft/25 text-piel-navy">
                      <item.icon aria-hidden className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-semibold text-piel-navy">{item.title}</p>
                      <p className="no-justify mt-0.5 text-sm text-piel-text/70">{item.text}</p>
                    </div>
                  </div>
                </Reveal>
                </li>
              ))}
            </ul>

            <Reveal delay={450}>
              <ul className="mt-6 flex flex-wrap gap-2 text-xs font-medium text-piel-navy/80">
                <li className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 ring-1 ring-piel-navy/5">
                  <ShieldIcon aria-hidden className="h-4 w-4 text-piel-blue" />
                  Pago seguro con Mercado Pago
                </li>
                <li className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 ring-1 ring-piel-navy/5">
                  <ShieldIcon aria-hidden className="h-4 w-4 text-piel-blue" />
                  Mensual: lo das de baja cuando quieras
                </li>
                {hayTransferencia && (
                  <li>
                    <a
                      href="#transferencia"
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 ring-1 ring-piel-navy/5 transition hover:bg-white"
                    >
                      También por transferencia
                      <span aria-hidden>↓</span>
                    </a>
                  </li>
                )}
              </ul>
            </Reveal>
          </div>
        </div>
      </PageBody>

      {/* Transferencia bancaria. Un dato vacío en `datosBancarios` no se muestra; si
          quedan todos vacíos, el bloque no aparece. */}
      {hayTransferencia && (
        <PageBody tone="white" intensity="subtle" padding="lg">
          <div id="transferencia" className="grid scroll-mt-28 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)] lg:items-center lg:gap-16">
            <Reveal>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-piel-burgundy">
                Otra forma de colaborar
              </p>
              <h2 className="mt-3 text-3xl font-bold text-piel-navy sm:text-4xl">Transferencia bancaria</h2>
              <p className="mt-5 max-w-lg text-piel-text/75">
                Podés transferir el monto que quieras desde tu banco o billetera virtual. Después
                escribinos con el comprobante así podemos emitirte el recibo y agradecerte como
                corresponde.
              </p>
              <Link
                href="/contacto"
                className="group mt-7 inline-flex items-center gap-2 text-sm font-semibold text-piel-navy"
              >
                Enviar el comprobante
                <span aria-hidden className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </Reveal>

            <Reveal delay={120}>
              <div className="overflow-hidden rounded-[2rem] shadow-[0_30px_70px_-30px_rgb(30_26_71/0.5)] ring-1 ring-piel-navy/5">
                {destacados.length > 0 && (
                  <div className="bg-piel-gradient-navy relative grid gap-4 overflow-hidden p-6 text-white sm:p-8">
                    <span aria-hidden className="absolute -right-12 -top-14 h-44 w-44 rounded-full bg-white/10" />
                    {destacados.map((row) => (
                      <div key={row.label} className="relative flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white/60">
                            {row.label}
                          </p>
                          <p className="mt-1 break-all font-mono text-[0.95rem] font-semibold sm:text-lg sm:tracking-wide">
                            {row.value}
                          </p>
                        </div>
                        <CopyButton value={row.value} label={row.label} />
                      </div>
                    ))}
                  </div>
                )}
                {bankRows.length > 0 && (
                  <dl className="grid gap-x-6 gap-y-4 bg-white p-6 sm:grid-cols-2 sm:p-8">
                    {bankRows.map((row) => (
                      <div key={row.label} className={row.label === "Cuenta" || row.label === "Titular" ? "sm:col-span-2" : ""}>
                        <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-piel-burgundy">
                          {row.label}
                        </dt>
                        <dd className="mt-1 font-semibold text-piel-navy">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </Reveal>
          </div>
        </PageBody>
      )}

      {/* El texto largo va al pie: informa a quien quiera leerlo, sin tapar los montos. */}
      <PageBody tone={hayTransferencia ? "offwhite" : "white"} intensity="subtle" padding="lg">
        <TextImageSplit
          eyebrow="Juntos"
          title="Por qué tu aporte importa"
          body={paragraphs ?? []}
          image={image}
        />
      </PageBody>
    </>
  );
}
