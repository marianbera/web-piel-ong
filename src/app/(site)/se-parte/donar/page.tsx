import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import PageBody from "@/components/ui/PageBody";
import Card from "@/components/ui/Card";
import DonationForm from "@/components/sections/DonationForm";
import TextImageSplit from "@/components/sections/TextImageSplit";
import SectionHeading from "@/components/ui/SectionHeading";
import Reveal from "@/components/ui/Reveal";
import RichText from "@/components/ui/RichText";
import CopyButton from "@/components/ui/CopyButton";
import {
  bajaAporteMensualEmail,
  datosBancarios,
  DONACION_UNICA_HABILITADA,
  donarContent,
} from "@/lib/content/donar";
import { isMercadoPagoConfigured } from "@/lib/donaciones/mercadopago";

export const metadata: Metadata = {
  title: donarContent.header.title,
  description: donarContent.header.subtitle,
};

// Lee si Mercado Pago está habilitado, así que se arma en cada visita.
export const dynamic = "force-dynamic";

export default function DonarPage() {
  const { header, intro, paragraphs, image, amountOptions, durationOptions } = donarContent;
  const pagoOnlineActivo = isMercadoPagoConfigured();

  // Solo se muestran los datos bancarios que ya estén cargados.
  const bankRows = [
    { label: "Alias", value: datosBancarios.alias, copy: true },
    { label: "CBU", value: datosBancarios.cbu, copy: true },
    { label: "Titular", value: datosBancarios.titular },
    { label: "CUIT", value: datosBancarios.cuit, copy: true },
    { label: "Banco", value: datosBancarios.banco },
    { label: "Cuenta", value: datosBancarios.cuenta },
  ].filter((row) => row.value);

  return (
    <>
      <PageHeader {...header} />

      {/* Los montos arriba de todo: PIEL pidió verlos sin scrollear. */}
      <PageBody>
        <Reveal>
          <p className="max-w-2xl text-lg text-piel-text/80">
            <RichText text={intro} />
          </p>
        </Reveal>

        {pagoOnlineActivo ? (
          <Reveal delay={100} className="mt-8">
            {/* TODO(PIEL): falta definir el correo para dar de baja el aporte mensual
                (`bajaAporteMensualEmail` en lib/content/donar.ts). Mientras tanto el
                aviso solo menciona la baja desde la cuenta de Mercado Pago. */}
            <DonationForm
              amountOptions={amountOptions}
              durationOptions={durationOptions}
              allowOneTime={DONACION_UNICA_HABILITADA}
              type="individual"
              submitLabel="Donar ahora"
              bajaMensualEmail={bajaAporteMensualEmail || undefined}
            />
          </Reveal>
        ) : (
          /* TODO(PIEL): faltan las credenciales de Mercado Pago. Mientras tanto no se
             muestra un formulario que no puede cobrar — ver MERCADOPAGO-PIEL.md. */
          <Reveal delay={100} className="mt-8">
            <Card radius="brand" padding="lg" className="max-w-2xl">
              <p className="text-lg font-semibold text-piel-navy">
                Estamos terminando de habilitar la donación online.
              </p>
              <p className="mt-3 text-piel-text/75">
                {bankRows.length > 1
                  ? "Mientras tanto podés colaborar por transferencia bancaria, o escribirnos y te ayudamos a hacerlo."
                  : "Mientras tanto, escribinos y te contamos cómo colaborar."}
              </p>
              <Link
                href="/contacto"
                className="group mt-6 inline-flex items-center gap-2 text-sm font-semibold text-piel-navy"
              >
                Escribinos
                <span aria-hidden className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </Card>
          </Reveal>
        )}
      </PageBody>

      {/* Transferencia bancaria. Sin datos en `datosBancarios`, el bloque no aparece. */}
      {bankRows.length > 1 && (
        <PageBody tone="offwhite" intensity="subtle">
          <SectionHeading eyebrow="Otra forma de colaborar" title="Transferencia bancaria" />
          <Reveal className="mt-8">
            <Card radius="brand" padding="lg" className="max-w-2xl">
              <dl className="grid gap-4 sm:grid-cols-2">
                {bankRows.map((row) => (
                  <div key={row.label}>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-piel-burgundy">
                      {row.label}
                    </dt>
                    <dd className="mt-1 flex flex-wrap items-center gap-3 font-semibold text-piel-navy">
                      <span className="[overflow-wrap:anywhere]">{row.value}</span>
                      {row.copy && <CopyButton value={row.value} label={row.label} />}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-6 text-sm text-piel-text/70">
                Si donás por transferencia, escribinos con el comprobante así podemos emitirte el
                recibo y agradecerte como corresponde.
              </p>
            </Card>
          </Reveal>
        </PageBody>
      )}

      {/* El texto largo va al pie: informa a quien quiera leerlo, sin tapar los montos. */}
      <PageBody tone={bankRows.length > 1 ? "white" : "offwhite"} intensity="subtle">
        <TextImageSplit
          title="Por qué tu aporte importa"
          body={paragraphs ?? []}
          image={image}
        />
      </PageBody>
    </>
  );
}
