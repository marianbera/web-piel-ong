import type { Metadata } from "next";
import PageHeader from "@/components/ui/PageHeader";
import PageBody from "@/components/ui/PageBody";
import Card from "@/components/ui/Card";
import Reveal from "@/components/ui/Reveal";
import RichText from "@/components/ui/RichText";
import { contactoContent } from "@/lib/content/contacto";
import { mailtoUrl, siteContact, siteLegal, whatsappUrl } from "@/lib/content/site";

export const metadata: Metadata = {
  title: "Contacto",
  description: contactoContent.header.subtitle,
};

export default function ContactoPage() {
  const { header, intro, temas } = contactoContent;
  const mailto = (asunto: string) => `${mailtoUrl}?subject=${encodeURIComponent(asunto)}`;

  return (
    <>
      <PageHeader {...header} />

      <PageBody>
        <div className="grid gap-12 lg:grid-cols-3">
          <Reveal className="lg:col-span-2">
            <p className="text-lg text-piel-text/80">
              <RichText text={intro} />
            </p>

            {/* Sin formulario: los botones abren el mail de la persona con la
                casilla de PIEL ya cargada, así no hay que mantener un servicio
                de envío de emails. */}
            <div className="mt-8 rounded-3xl border border-piel-navy/10 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-semibold text-piel-navy">Escribinos un mail</h2>
              <p className="mt-2 text-sm text-piel-text/70">
                Se abre tu casilla de correo con el mensaje dirigido a{" "}
                <strong className="text-piel-navy">{siteContact.email}</strong>.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={mailtoUrl}
                  className="inline-flex items-center gap-2 rounded-full bg-piel-navy px-6 py-3 text-sm font-semibold text-white transition hover:bg-piel-navy/90"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1zm0 1l8 6 8-6" />
                  </svg>
                  Escribir un mail
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-piel-navy px-6 py-3 text-sm font-semibold text-piel-navy transition hover:bg-piel-navy hover:text-white"
                >
                  Escribir por WhatsApp
                </a>
              </div>

              <p className="mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-piel-burgundy">
                O elegí el tema
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {temas.map((tema) => (
                  <li key={tema.asunto}>
                    <a
                      href={mailto(tema.asunto)}
                      className="inline-block rounded-full border border-piel-navy/15 px-4 py-2 text-sm text-piel-navy transition hover:bg-piel-navy hover:text-white"
                    >
                      {tema.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <div className="flex flex-col gap-6">
            <Reveal delay={80}>
              <Card>
                <h2 className="text-lg font-semibold text-piel-navy">Datos de contacto</h2>
                <ul className="mt-4 flex flex-col gap-3 text-sm text-piel-text/80">
                  <li>{siteContact.address}</li>
                  <li>
                    <a href={`tel:${siteContact.phone}`} className="hover:text-piel-navy">
                      {siteLegal.alternatePhone}
                    </a>
                  </li>
                  <li>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-piel-navy"
                    >
                      WhatsApp: {siteContact.whatsapp}
                    </a>
                  </li>
                  <li>
                    <a href={`mailto:${siteContact.email}`} className="hover:text-piel-navy">
                      {siteContact.email}
                    </a>
                  </li>
                </ul>
              </Card>
            </Reveal>

            <Reveal delay={160}>
              <Card>
                <h2 className="text-lg font-semibold text-piel-navy">Sobre la institución</h2>
                <ul className="mt-4 flex flex-col gap-2 text-sm text-piel-text/80">
                  <li>{siteLegal.legalEntity}</li>
                  <li>{siteLegal.legalPersonality}</li>
                  <li>{siteLegal.publicBenefitEntity}</li>
                  <li>Fundada el {siteLegal.foundedOn}</li>
                </ul>
                <p className="mt-4 text-sm text-piel-text/80">
                  <RichText text={siteLegal.smileTrainPartnership} />
                </p>
              </Card>
            </Reveal>
          </div>
        </div>
      </PageBody>
    </>
  );
}
