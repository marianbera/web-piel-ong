/**
 * Generador mínimo de planillas .xlsx, sin dependencias.
 *
 * Un .xlsx es un ZIP con unos pocos XML adentro. Acá se arma ese ZIP "sin
 * comprimir" (método store), que todos los programas aceptan: alcanza para
 * exportar unas cientos de filas y nos ahorra sumar una librería pesada.
 *
 * Los textos van como "inlineStr": Excel nunca los interpreta como fórmula, así
 * que un nombre como "=HYPERLINK(...)" cargado desde el formulario público queda
 * como texto plano (el agujero clásico de "CSV injection" no aplica).
 */

export type Celda = string | number | Date | null | undefined;

export interface Columna {
  titulo: string;
  /** Ancho en caracteres. */
  ancho?: number;
  /** Formato de los números de la columna. */
  formato?: "moneda";
}

export interface Hoja {
  nombre: string;
  columnas: Columna[];
  filas: Celda[][];
}

// Índices de cellXfs en styles.xml.
const ESTILO = { normal: 0, fecha: 1, encabezado: 2, moneda: 3 } as const;

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy hh:mm"/><numFmt numFmtId="165" formatCode="&quot;$&quot; #,##0"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
</cellXfs>
</styleSheet>`;

function escaparXml(texto: string) {
  return texto
    // Caracteres de control que XML no admite (rompen el archivo entero).
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function letraColumna(indice: number) {
  let letra = "";
  for (let n = indice + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    letra = String.fromCharCode(65 + ((n - 1) % 26)) + letra;
  }
  return letra;
}

/** Fecha → número de serie de Excel, con la hora local (la que ve PIEL en el panel). */
function serieExcel(fecha: Date) {
  const local = Date.UTC(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate(),
    fecha.getHours(),
    fecha.getMinutes(),
    fecha.getSeconds()
  );
  return local / 86_400_000 + 25_569;
}

function celdaXml(valor: Celda, ref: string, columna: Columna) {
  if (valor === null || valor === undefined || valor === "") return "";
  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime()) ? "" : `<c r="${ref}" s="${ESTILO.fecha}"><v>${serieExcel(valor)}</v></c>`;
  }
  if (typeof valor === "number") {
    if (!Number.isFinite(valor)) return "";
    const estilo = columna.formato === "moneda" ? ESTILO.moneda : ESTILO.normal;
    return `<c r="${ref}" s="${estilo}"><v>${valor}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escaparXml(valor)}</t></is></c>`;
}

function hojaXml(hoja: Hoja) {
  const ultimaColumna = letraColumna(Math.max(hoja.columnas.length - 1, 0));
  const ultimaFila = hoja.filas.length + 1;

  const cols = hoja.columnas
    .map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.ancho ?? 16}" customWidth="1"/>`)
    .join("");

  const encabezado = hoja.columnas
    .map(
      (c, i) =>
        `<c r="${letraColumna(i)}1" s="${ESTILO.encabezado}" t="inlineStr"><is><t>${escaparXml(c.titulo)}</t></is></c>`
    )
    .join("");

  const filas = hoja.filas
    .map((fila, f) => {
      const celdas = hoja.columnas
        .map((columna, c) => celdaXml(fila[c], `${letraColumna(c)}${f + 2}`, columna))
        .join("");
      return `<row r="${f + 2}">${celdas}</row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${cols}</cols>
<sheetData><row r="1">${encabezado}</row>${filas}</sheetData>
<autoFilter ref="A1:${ultimaColumna}${ultimaFila}"/>
</worksheet>`;
}

/** Excel no acepta nombres de hoja de más de 31 caracteres ni con []:*?/\ */
function nombreHoja(nombre: string) {
  return nombre.replace(/[[\]:*?/\\]/g, " ").slice(0, 31) || "Hoja";
}

function workbookXml(hojas: Hoja[]) {
  const sheets = hojas
    .map((h, i) => `<sheet name="${escaparXml(nombreHoja(h.nombre))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join("");
  // El rango del autofiltro de cada hoja, como lo guarda Excel.
  const nombres = hojas
    .map((h, i) => {
      const fin = `$${letraColumna(Math.max(h.columnas.length - 1, 0))}$${h.filas.length + 1}`;
      const hoja = nombreHoja(h.nombre).replace(/'/g, "''");
      return `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${escaparXml(hoja)}'!$A$1:${fin}</definedName>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>${sheets}</sheets>
<definedNames>${nombres}</definedNames>
</workbook>`;
}

function archivosXlsx(hojas: Hoja[]): [string, string][] {
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${hojas
  .map(
    (_, i) =>
      `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
  )
  .join("\n")}
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${hojas
  .map(
    (_, i) =>
      `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
  )
  .join("\n")}
<Relationship Id="rId${hojas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  return [
    ["[Content_Types].xml", contentTypes],
    ["_rels/.rels", rels],
    ["xl/workbook.xml", workbookXml(hojas)],
    ["xl/_rels/workbook.xml.rels", workbookRels],
    ["xl/styles.xml", STYLES],
    ...hojas.map((h, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, hojaXml(h)]),
  ];
}

// ---- ZIP (método store, sin compresión) ----

const TABLA_CRC = (() => {
  const tabla = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tabla[n] = c >>> 0;
  }
  return tabla;
})();

function crc32(datos: Uint8Array) {
  let crc = 0xffffffff;
  for (let i = 0; i < datos.length; i++) crc = TABLA_CRC[(crc ^ datos[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function zip(archivos: [string, string][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const DOS_FECHA = 0x0021; // 01/01/1980: la fecha interna da igual.
  const locales: Uint8Array[] = [];
  const centrales: Uint8Array[] = [];
  let desplazamiento = 0;

  for (const [nombre, contenido] of archivos) {
    const nombreBytes = enc.encode(nombre);
    const datos = enc.encode(contenido);
    const crc = crc32(datos);

    const local = new Uint8Array(30 + nombreBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // versión necesaria
    lv.setUint16(6, 0x0800, true); // nombres en UTF-8
    lv.setUint16(8, 0, true); // método: store
    lv.setUint16(10, 0, true);
    lv.setUint16(12, DOS_FECHA, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, datos.length, true);
    lv.setUint32(22, datos.length, true);
    lv.setUint16(26, nombreBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nombreBytes, 30);

    const central = new Uint8Array(46 + nombreBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, DOS_FECHA, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, datos.length, true);
    cv.setUint32(24, datos.length, true);
    cv.setUint16(28, nombreBytes.length, true);
    cv.setUint32(42, desplazamiento, true);
    central.set(nombreBytes, 46);

    locales.push(local, datos);
    centrales.push(central);
    desplazamiento += local.length + datos.length;
  }

  const tamanoCentral = centrales.reduce((total, c) => total + c.length, 0);
  const fin = new Uint8Array(22);
  const fv = new DataView(fin.buffer);
  fv.setUint32(0, 0x06054b50, true);
  fv.setUint16(8, archivos.length, true);
  fv.setUint16(10, archivos.length, true);
  fv.setUint32(12, tamanoCentral, true);
  fv.setUint32(16, desplazamiento, true);

  const partes = [...locales, ...centrales, fin];
  const salida = new Uint8Array(partes.reduce((total, p) => total + p.length, 0));
  let pos = 0;
  for (const parte of partes) {
    salida.set(parte, pos);
    pos += parte.length;
  }
  return salida;
}

/** Arma un .xlsx con una solapa por cada hoja. */
export function crearXlsx(hojas: Hoja[]): Blob {
  return new Blob([zip(archivosXlsx(hojas))], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
