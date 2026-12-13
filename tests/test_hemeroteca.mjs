import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  computePendingByYear,
  computeSummary,
  computeTimeline,
  decodeCompactCatalog,
  encodeCompactCatalog,
  extractCalendarYear,
  filterRecords,
  formatWaybackTimestamp,
  normalizeRecords,
  parseCsv,
  toCsv,
} from "../src/lib/hemeroteca.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

test("parseCsv handles UTF-8 BOM, quotes, escaped quotes, and CRLF/LF", () => {
  const sample =
    '\uFEFFPeriodico,Subtitulo,Fecha\r\n' +
    '"La Patria","Diario ""Político"", Comercial","lunes 19 de Abril, 1880"\r\n' +
    '"El Estado","Oficial","martes 20 de Abril, 1880"\n';

  const rows = parseCsv(sample);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], {
    Periodico: "La Patria",
    Subtitulo: 'Diario "Político", Comercial',
    Fecha: "lunes 19 de Abril, 1880",
  });
  assert.equal(rows[1].Periodico, "El Estado");
});

test("extractCalendarYear and formatWaybackTimestamp handle valid and fallback cases", () => {
  assert.equal(extractCalendarYear({ Fecha: "jueves 1 de Abril, 1937", PDF_URL: "", Anio: "1" }), 1937);
  assert.equal(
    extractCalendarYear({
      Fecha: "",
      PDF_URL: "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1938/foo.pdf",
      Anio: "",
    }),
    1938,
  );
  assert.equal(extractCalendarYear({ Fecha: "", PDF_URL: "", Anio: "1921" }), 1921);
  assert.equal(extractCalendarYear({ Fecha: "", PDF_URL: "", Anio: "3" }), null);

  assert.equal(formatWaybackTimestamp("20240227173332"), "2024-02-27 17:33 UTC");
  assert.equal(formatWaybackTimestamp(""), "");
  assert.equal(formatWaybackTimestamp("invalid"), "");
});

test("encodeCompactCatalog and decodeCompactCatalog preserve exact http/https schemes and fields", () => {
  const records = normalizeRecords([
    {
      Periodico: "La Patria",
      Anio: "1",
      Numero: "3",
      Fecha: "lunes 19 de Abril, 1880",
      Paginas: "2",
      PDF_URL: "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-patria/1880/a.pdf",
      Wayback_Available: "true",
      Wayback_Timestamp: "20240304110735",
      Wayback_URL: "https://web.archive.org/web/20240304110735/http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-patria/1880/a.pdf",
      Wayback_PDF_URL: "https://web.archive.org/web/20240304110735id_/http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-patria/1880/a.pdf",
      Wayback_MimeType: "application/pdf",
      Origen: "hemeroteca",
    },
    {
      Periodico: "El Comercio",
      Anio: "5",
      Numero: "804",
      Fecha: "miércoles 28 de Junio, 1882",
      Paginas: "4",
      PDF_URL: "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-comercio/1882/b.pdf",
      Wayback_Available: "true",
      Wayback_Timestamp: "20250725001435",
      Wayback_URL: "https://web.archive.org/web/20250725001435/https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-comercio/1882/b.pdf",
      Wayback_PDF_URL: "https://web.archive.org/web/20250725001435id_/https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-comercio/1882/b.pdf",
      Wayback_MimeType: "application/pdf",
      Origen: "wayback",
    },
    {
      Periodico: "El Estado",
      Anio: "1",
      Numero: "4",
      Fecha: "martes 20 de Abril, 1880",
      Paginas: "2",
      PDF_URL: "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-estado/1880/c.pdf",
      Wayback_Available: "false",
      Origen: "hemeroteca",
    },
  ]);

  const decoded = decodeCompactCatalog(encodeCompactCatalog(records));
  assert.equal(decoded.length, 3);
  assert.equal(decoded[0].waybackUrl, records[0].waybackUrl);
  assert.equal(decoded[0].waybackPdfUrl, records[0].waybackPdfUrl);
  assert.equal(decoded[1].waybackUrl, records[1].waybackUrl);
  assert.equal(decoded[1].waybackPdfUrl, records[1].waybackPdfUrl);
  assert.equal(decoded[1].origen, "wayback");
  assert.equal(decoded[2].available, false);
  assert.equal(decoded[2].pdfUrl, records[2].pdfUrl);
});

test("filterRecords, computePendingByYear, and toCsv work as expected", () => {
  const records = normalizeRecords([
    {
      Periodico: "La Calle",
      Anio: "1937",
      Numero: "12",
      Fecha: "jueves 1 de Abril, 1937",
      PDF_URL: "https://example.org/la-calle/1937/a.pdf",
      Wayback_Available: "true",
      Wayback_Timestamp: "20240224080133",
      Wayback_PDF_URL: "https://web.archive.org/web/20240224080133id_/http://example.org/a.pdf",
      Origen: "wayback",
    },
    {
      Periodico: "El Diario",
      Anio: "5",
      Numero: "99",
      Fecha: "viernes 5 de Mayo, 1922",
      PDF_URL: "https://example.org/el-diario/1922/b.pdf",
      Wayback_Available: "false",
      Origen: "hemeroteca",
    },
  ]);

  assert.equal(filterRecords(records, { status: "available" }).length, 1);
  assert.equal(filterRecords(records, { status: "pending" }).length, 1);
  assert.equal(filterRecords(records, { status: "pending", periodico: "El Diario", year: "1922" }).length, 1);
  assert.equal(filterRecords(records, { query: "abril" }).length, 1);
  assert.deepEqual(computePendingByYear(records), [{ year: 1922, count: 1 }]);

  const exported = toCsv(filterRecords(records, { status: "pending" }), ["Periodico", "PDF_URL", "Origen"]);
  assert.ok(exported.startsWith("\uFEFFPeriodico,PDF_URL,Origen\n"));
  assert.ok(exported.includes("El Diario,https://example.org/el-diario/1922/b.pdf,hemeroteca"));
});

test("integration: data/datasets/hemeroteca_completa.csv summary, timeline, and compact round-trip", () => {
  const csvPath = path.join(repoRoot, "data", "datasets", "hemeroteca_completa.csv");
  const records = normalizeRecords(parseCsv(fs.readFileSync(csvPath, "utf8")));
  const summary = computeSummary(records);
  const timeline = computeTimeline(records);

  assert.equal(summary.totals.total, 13958);
  assert.equal(summary.totals.available, 2232);
  assert.equal(summary.totals.pending, 11726);
  assert.equal(summary.totals.availableFromCatalog, 1460);
  assert.equal(summary.totals.availableFromWayback, 772);
  assert.equal(summary.totals.totalNewspapers, 19);
  assert.equal(summary.totals.completeNewspapers, 5);
  assert.equal(summary.totals.newspapersWithPending, 14);

  assert.equal(timeline.length, 41);
  assert.equal(timeline[0].year, 1873);
  assert.equal(timeline.at(-1).year, 1942);
  assert.equal(timeline.reduce((acc, y) => acc + y.available, 0), 2232);
  assert.equal(timeline.reduce((acc, y) => acc + y.pending, 0), 11726);

  const decoded = decodeCompactCatalog(encodeCompactCatalog(records));
  assert.equal(decoded.length, records.length);
  for (let i = 0; i < records.length; i += 1) {
    assert.equal(decoded[i].pdfUrl, records[i].pdfUrl);
    assert.equal(decoded[i].waybackPdfUrl, records[i].waybackPdfUrl);
    assert.equal(decoded[i].waybackUrl, records[i].waybackUrl);
    assert.equal(decoded[i].origen, records[i].origen);
  }
});
