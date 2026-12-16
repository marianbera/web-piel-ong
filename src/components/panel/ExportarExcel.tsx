"use client";

import type { Donacion, Suscripcion, Transferencia } from "@/lib/donaciones/db";
import { modalidad, nombreMedio } from "@/lib/donaciones/formato";
import type { NuevoDonante } from "@/lib/donaciones/nuevos";
import { crearXlsx, type Hoja } from "@/lib/xlsx";
import { secondaryButton } from "@/components/panel/ui";

const capital = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
const aFecha = (valor: string | null) => (valor ? new Date(valor) : null);

function hojaDonaciones(donaciones: Donacion[]): Hoja {
  return {
    nombre: "Donaciones",
    columnas: [
      { titulo: "Fecha", ancho: 17 },
      { titulo: "Nombre", ancho: 26 },
      { titulo: "Email", ancho: 30 },
      { titulo: "Monto", ancho: 13, formato: "moneda" },
      { titulo: "Moneda", ancho: 9 },
      { titulo: "Modalidad", ancho: 15 },
      { titulo: "Estado", ancho: 12 },
      { titulo: "Medio de pago", ancho: 22 },
      { titulo: "ID de pago", ancho: 16 },
      { titulo: "Referencia", ancho: 38 },
    ],
    filas: donaciones.map((d) => [
      aFecha(d.creado_en),
      d.nombre,
      d.email,
      Number(d.monto),
      d.moneda,
      modalidad(d.frecuencia),
      capital(d.estado),
      d.metodo_pago ? nombreMedio(d.metodo_pago) : "",
      d.mp_payment_id ?? "",
      d.referencia,
    ]),
  };
}

function hojaAportes(suscripciones: Suscripcion[]): Hoja {
  return {
    nombre: "Aportes mensuales",
    columnas: [
      { titulo: "Alta", ancho: 17 },
      { titulo: "Nombre", ancho: 26 },
      { titulo: "Email", ancho: 30 },
      { titulo: "Monto por mes", ancho: 14, formato: "moneda" },
      { titulo: "Moneda", ancho: 9 },
      { titulo: "Duración (meses)", ancho: 17 },
      { titulo: "Hasta", ancho: 17 },
      { titulo: "Estado", ancho: 12 },
      { titulo: "ID de suscripción", ancho: 34 },
      { titulo: "Referencia", ancho: 38 },
    ],
    filas: suscripciones.map((s) => [
      aFecha(s.creado_en),
      s.nombre,
      s.email,
      Number(s.monto),
      s.moneda,
      s.meses ?? "Sin fecha de fin",
      aFecha(s.fin),
      capital(s.estado),
      s.mp_preapproval_id ?? "",
      s.referencia,
    ]),
  };
}

/** "2026-12-15" → fecha a mediodía UTC, para que Excel no la corra de día. */
const aDia = (valor: string) => new Date(`${valor}T12:00:00Z`);

function hojaTransferencias(transferencias: Transferencia[]): Hoja {
  return {
    nombre: "Transferencias",
    columnas: [
      { titulo: "Acreditada", ancho: 13 },
      { titulo: "Nombre", ancho: 26 },
      { titulo: "DNI o CUIT", ancho: 16 },
      { titulo: "Email", ancho: 30 },
      { titulo: "Monto", ancho: 13, formato: "moneda" },
      { titulo: "Moneda", ancho: 9 },
      { titulo: "Modalidad", ancho: 15 },
      { titulo: "Medio de pago", ancho: 22 },
      { titulo: "Banco de origen", ancho: 20 },
      { titulo: "N° de operación", ancho: 22 },
      { titulo: "Notas", ancho: 40 },
    ],
    filas: transferencias.map((t) => [
      aDia(t.fecha),
      t.nombre,
      t.documento,
      t.email,
      Number(t.monto),
      t.moneda,
      t.frecuencia === "mensual" ? "Aporte mensual" : "Única",
      "Transferencia bancaria",
      t.banco_origen,
      t.comprobante,
      t.notas,
    ]),
  };
}

const MEDIO_NUEVO: Record<NuevoDonante["medio"], string> = {
  unica: "Donación única",
  mensual: "Aporte mensual",
  transferencia: "Transferencia bancaria",
};

function hojaNuevos(nuevos: NuevoDonante[]): Hoja {
  return {
    nombre: "Nuevos donantes",
    columnas: [
      { titulo: "Primer aporte", ancho: 17 },
      { titulo: "Nombre", ancho: 26 },
      { titulo: "Email", ancho: 30 },
      { titulo: "DNI o CUIT", ancho: 16 },
      { titulo: "Monto", ancho: 13, formato: "moneda" },
      { titulo: "Cómo donó", ancho: 20 },
      { titulo: "Medio de pago", ancho: 22 },
      { titulo: "Aportes desde entonces", ancho: 12 },
      { titulo: "Nuevo hasta", ancho: 13 },
      { titulo: "Agradecido el", ancho: 17 },
    ],
    filas: nuevos.map((n) => [
      new Date(n.primerAporte),
      n.nombre,
      n.email,
      n.documento,
      n.monto,
      MEDIO_NUEVO[n.medio],
      n.metodoPago ? nombreMedio(n.metodoPago) : n.medio === "transferencia" ? "Transferencia bancaria" : "",
      n.aportes,
      aDia(n.hasta),
      aFecha(n.agradecidoEn),
    ]),
  };
}

/**
 * Descarga un Excel con una solapa por tabla: donaciones, aportes mensuales,
 * transferencias y, si hay, nuevos donantes.
 */
export default function ExportarExcel({
  donaciones,
  suscripciones,
  transferencias,
  nuevos = [],
}: {
  donaciones: Donacion[];
  suscripciones: Suscripcion[];
  transferencias: Transferencia[];
  nuevos?: NuevoDonante[];
}) {
  const descargar = () => {
    const archivo = crearXlsx([
      ...(nuevos.length ? [hojaNuevos(nuevos)] : []),
      hojaDonaciones(donaciones),
      hojaAportes(suscripciones),
      hojaTransferencias(transferencias),
    ]);
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = `donaciones-piel-${new Date().toISOString().slice(0, 10)}.xlsx`;
    enlace.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button type="button" onClick={descargar} className={secondaryButton}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v11M7 10l5 5 5-5M5 20h14" />
      </svg>
      Exportar a Excel
    </button>
  );
}
