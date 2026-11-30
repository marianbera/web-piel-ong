import type { Metadata } from "next";
import PageHeader from "@/components/ui/PageHeader";
import HubSection from "@/components/sections/HubSection";
import DonateBand from "@/components/sections/DonateBand";
import { sePartHub } from "@/lib/content/se-parte";

export const metadata: Metadata = {
  title: sePartHub.header.title,
  description: sePartHub.header.subtitle,
};

// Muestra "Donar online" según si Mercado Pago está conectado: se arma en cada visita.
export const dynamic = "force-dynamic";

export default function SePartePage() {
  return (
    <>
      <PageHeader {...sePartHub.header} />
      <HubSection intro={sePartHub.intro} sections={sePartHub.sections} />
      {/* Cierre de conversión, con el pago online si está habilitado. */}
      <DonateBand />
    </>
  );
}
