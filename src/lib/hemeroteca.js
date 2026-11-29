/**
 * Shared CSV parsing, compact catalog encoding/decoding, timeline, summary, and filtering helpers.
 * Free of browser or Node-only globals so it runs identically in Astro SSG, browsers, and Node tests.
 */

export const BASE_ORIGIN = "https://hemeroteca.vicepresidencia.gob.bo";
export const WAYBACK_PREFIX = "https://web.archive.org/web/";

export const CSV_EXPORT_COLUMNS = [
  "Periodico",
  "Subtitulo",
  "Editor",
  "Anio",
  "Numero",
  "Fecha",
  "Paginas",
  "PDF_URL",
  "Origen",
];

/**
 * Parse RFC-4180 CSV text (including optional UTF-8 BOM and quoted fields).
 * @param {string} text
 * @returns {Array<Record<string, string>>}
 */
export function parseCsv(text) {
  const cleanText = text.startsWith("\uFEFF") ? text.slice(1) : text;
  if (!cleanText.trim()) {
    return [];
  }

  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];

    if (inQuotes) {
      if (ch === '"') {
        if (cleanText[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && cleanText[i + 1] === "\n") {
        i += 1;
      }
      row.push(field);
      field = "";
      if (row.length > 1 || row[0] !== "") {
        rows.push(row);
      }
      row = [];
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.length > 1 || row[0] !== "") {
      rows.push(row);
    }
  }

  if (rows.length <= 1) {
    return [];
  }

  const headers = rows[0];
  const records = [];
  for (let r = 1; r < rows.length; r += 1) {
    const values = rows[r];
    const obj = {};
    for (let c = 0; c < headers.length; c += 1) {
      obj[headers[c]] = values[c] ?? "";
    }
    records.push(obj);
  }
  return records;
}

/**
 * Extract the 4-digit calendar year from Fecha, PDF_URL folder, or 4-digit Anio.
 * @param {Record<string, string>} row
 * @returns {number | null}
 */
export function extractCalendarYear(row) {
  const fecha = row.Fecha || "";
  const fechaMatch = fecha.match(/\b(18\d{2}|19\d{2}|20\d{2})\b/);
  if (fechaMatch) {
    return Number(fechaMatch[1]);
  }

  const pdfUrl = row.PDF_URL || "";
  const urlMatch = pdfUrl.match(/\/(18\d{2}|19\d{2}|20\d{2})(?:\/|[^\d]|$)/);
  if (urlMatch) {
    return Number(urlMatch[1]);
  }

  const anio = (row.Anio || "").trim();
  if (/^(18\d{2}|19\d{2}|20\d{2})$/.test(anio)) {
    return Number(anio);
  }

  return null;
}

/**
 * Format a 14-digit Wayback timestamp (YYYYMMDDHHMMSS) as YYYY-MM-DD HH:MM UTC.
 * @param {string} ts
 * @returns {string}
 */
export function formatWaybackTimestamp(ts) {
  const clean = (ts || "").trim();
  if (!/^\d{14}$/.test(clean)) {
    return "";
  }
  return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)} ${clean.slice(8, 10)}:${clean.slice(10, 12)} UTC`;
}

function buildSearchText(record) {
  return [
    record.periodico,
    record.subtitulo,
    record.editor,
    record.anio,
    record.numero,
    record.fecha,
    record.calendarYear !== null ? String(record.calendarYear) : "",
    record.pdfUrl,
    record.waybackTimestamp,
    record.origen,
  ]
    .join(" ")
    .toLowerCase();
}

/**
 * Normalize raw CSV rows into typed records ready for fast filtering and display.
 * @param {Array<Record<string, string>>} rawRows
 */
export function normalizeRecords(rawRows) {
  return rawRows.map((row, index) => {
    const periodico = (row.Periodico || "").trim() || "(Sin nombre)";
    const subtitulo = (row.Subtitulo || "").trim();
    const editor = (row.Editor || "").trim();
    const anio = (row.Anio || "").trim();
    const numero = (row.Numero || "").trim();
    const fecha = (row.Fecha || "").trim();
    const paginas = (row.Paginas || "").trim();
    const pdfUrl = (row.PDF_URL || "").trim();
    const available = (row.Wayback_Available || "").trim().toLowerCase() === "true";
    const waybackTimestamp = (row.Wayback_Timestamp || "").trim();
    const waybackDate = formatWaybackTimestamp(waybackTimestamp);
    const waybackUrl = (row.Wayback_URL || "").trim();
    const waybackPdfUrl = (row.Wayback_PDF_URL || "").trim();
    const waybackMime = (row.Wayback_MimeType || "").trim();
    const origen = (row.Origen || "").trim() || "hemeroteca";
    const calendarYear = extractCalendarYear(row);

    const record = {
      id: index + 1,
      periodico,
      subtitulo,
      editor,
      anio,
      numero,
      fecha,
      paginas,
      pdfUrl,
      available,
      waybackTimestamp,
      waybackDate,
      waybackUrl,
      waybackPdfUrl,
      waybackMime,
      origen,
      calendarYear,
      searchText: "",
    };
    record.searchText = buildSearchText(record);
    return record;
  });
}

/**
 * Compute global totals and per-newspaper summary statistics.
 * @param {ReturnType<typeof normalizeRecords>} records
 */
export function computeSummary(records) {
  let available = 0;
  let availableFromCatalog = 0;
  let availableFromWayback = 0;
  const map = new Map();

  for (const r of records) {
    let entry = map.get(r.periodico);
    if (!entry) {
      entry = {
        periodico: r.periodico,
        total: 0,
        available: 0,
        pending: 0,
        waybackOnly: 0,
        minYear: null,
        maxYear: null,
      };
      map.set(r.periodico, entry);
    }

    entry.total += 1;
    if (r.available) {
      available += 1;
      entry.available += 1;
      if (r.origen === "wayback") {
        availableFromWayback += 1;
        entry.waybackOnly += 1;
      } else {
        availableFromCatalog += 1;
      }
    } else {
      entry.pending += 1;
    }

    if (r.calendarYear !== null) {
      if (entry.minYear === null || r.calendarYear < entry.minYear) {
        entry.minYear = r.calendarYear;
      }
      if (entry.maxYear === null || r.calendarYear > entry.maxYear) {
        entry.maxYear = r.calendarYear;
      }
    }
  }

  const byNewspaper = [];
  let completeNewspapers = 0;
  let newspapersWithPending = 0;
  let zeroCoverageNewspapers = 0;

  for (const entry of map.values()) {
    const coveragePct = entry.total > 0 ? (entry.available / entry.total) * 100 : 0;
    let status = "partial";
    if (entry.pending === 0) {
      status = "complete";
      completeNewspapers += 1;
    } else if (entry.available === 0) {
      status = "none";
      zeroCoverageNewspapers += 1;
      newspapersWithPending += 1;
    } else {
      newspapersWithPending += 1;
    }

    byNewspaper.push({
      ...entry,
      coveragePct,
      status,
    });
  }

  byNewspaper.sort((a, b) => b.pending - a.pending || a.periodico.localeCompare(b.periodico, "es"));

  const total = records.length;
  const pending = total - available;

  return {
    totals: {
      total,
      available,
      pending,
      availableFromCatalog,
      availableFromWayback,
      coveragePct: total > 0 ? (available / total) * 100 : 0,
      totalNewspapers: byNewspaper.length,
      completeNewspapers,
      newspapersWithPending,
      zeroCoverageNewspapers,
    },
    byNewspaper,
  };
}

/**
 * Compute chronological year timeline counts (available vs pending) across all years.
 * @param {ReturnType<typeof normalizeRecords>} records
 * @returns {Array<{ year: number, available: number, pending: number, total: number }>}
 */
export function computeTimeline(records) {
  const map = new Map();
  for (const r of records) {
    if (r.calendarYear === null) {
      continue;
    }
    let entry = map.get(r.calendarYear);
    if (!entry) {
      entry = { year: r.calendarYear, available: 0, pending: 0, total: 0 };
      map.set(r.calendarYear, entry);
    }
    entry.total += 1;
    if (r.available) {
      entry.available += 1;
    } else {
      entry.pending += 1;
    }
  }
  return Array.from(map.values()).sort((a, b) => a.year - b.year);
}

/**
 * Aggregate pending records by calendar year (optionally scoped to one newspaper).
 * @param {ReturnType<typeof normalizeRecords>} records
 * @param {string} [periodico]
 * @returns {Array<{ year: number | 'Sin año', count: number }>}
 */
export function computePendingByYear(records, periodico = "") {
  const counts = new Map();
  for (const r of records) {
    if (r.available) {
      continue;
    }
    if (periodico && r.periodico !== periodico) {
      continue;
    }
    const key = r.calendarYear !== null ? r.calendarYear : "Sin año";
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => {
      if (a.year === "Sin año") return 1;
      if (b.year === "Sin año") return -1;
      return Number(a.year) - Number(b.year);
    });
}

function extractWaybackOriginal(waybackUrl, ts) {
  if (!waybackUrl || !ts) {
    return "";
  }
  const marker = `${WAYBACK_PREFIX}${ts}/`;
  if (waybackUrl.startsWith(marker)) {
    return waybackUrl.slice(marker.length);
  }
  return "";
}

/**
 * Compress normalized records into a compact JSON payload while preserving exact Wayback original schemes.
 * @param {ReturnType<typeof normalizeRecords>} records
 */
export function encodeCompactCatalog(records) {
  const papers = [];
  const paperIdxMap = new Map();
  const rows = [];

  for (const r of records) {
    let pIdx = paperIdxMap.get(r.periodico);
    if (pIdx === undefined) {
      pIdx = papers.length;
      papers.push(r.periodico);
      paperIdxMap.set(r.periodico, pIdx);
    }

    const relPath = r.pdfUrl.startsWith(BASE_ORIGIN)
      ? r.pdfUrl.slice(BASE_ORIGIN.length)
      : r.pdfUrl;

    let wbOrigFlag = "";
    if (r.available) {
      const orig = extractWaybackOriginal(r.waybackUrl, r.waybackTimestamp);
      if (orig === `http://hemeroteca.vicepresidencia.gob.bo${relPath}`) {
        wbOrigFlag = 0;
      } else if (orig === `https://hemeroteca.vicepresidencia.gob.bo${relPath}`) {
        wbOrigFlag = 1;
      } else {
        wbOrigFlag = orig;
      }
    }

    const row = [
      r.id,
      pIdx,
      r.anio,
      r.numero,
      r.fecha,
      r.paginas,
      relPath,
      r.available ? 1 : 0,
      r.waybackTimestamp,
      wbOrigFlag,
      r.origen === "wayback" ? 1 : 0,
      r.calendarYear,
    ];
    if (r.available && r.waybackMime && r.waybackMime !== "application/pdf") {
      row.push(r.waybackMime);
    }
    rows.push(row);
  }

  return { papers, rows };
}

/**
 * Decode compact catalog payload back into normalized records.
 * @param {{ papers: string[], rows: Array<Array<unknown>> }} payload
 */
export function decodeCompactCatalog(payload) {
  const papers = payload.papers || [];
  return (payload.rows || []).map((row) => {
    const [
      id,
      pIdx,
      anio,
      numero,
      fecha,
      paginas,
      relPath,
      availBit,
      wbTs,
      wbOrigFlag,
      origenBit,
      calendarYear,
      customMime,
    ] = row;

    const pathStr = String(relPath || "");
    const pdfUrl = pathStr.startsWith("/") ? `${BASE_ORIGIN}${pathStr}` : pathStr;
    const available = availBit === 1;
    const ts = String(wbTs || "");

    let waybackUrl = "";
    let waybackPdfUrl = "";
    if (available && ts) {
      let orig = "";
      if (wbOrigFlag === 0) {
        orig = `http://hemeroteca.vicepresidencia.gob.bo${pathStr}`;
      } else if (wbOrigFlag === 1) {
        orig = `https://hemeroteca.vicepresidencia.gob.bo${pathStr}`;
      } else {
        orig = String(wbOrigFlag || "");
      }
      if (orig) {
        waybackUrl = `${WAYBACK_PREFIX}${ts}/${orig}`;
        waybackPdfUrl = `${WAYBACK_PREFIX}${ts}id_/${orig}`;
      }
    }

    const record = {
      id: Number(id),
      periodico: papers[Number(pIdx)] || "(Sin nombre)",
      subtitulo: "",
      editor: "",
      anio: String(anio || ""),
      numero: String(numero || ""),
      fecha: String(fecha || ""),
      paginas: String(paginas || ""),
      pdfUrl,
      available,
      waybackTimestamp: ts,
      waybackDate: formatWaybackTimestamp(ts),
      waybackUrl,
      waybackPdfUrl,
      waybackMime: available ? String(customMime || "application/pdf") : "",
      origen: origenBit === 1 ? "wayback" : "hemeroteca",
      calendarYear: calendarYear === null || calendarYear === undefined ? null : Number(calendarYear),
      searchText: "",
    };
    record.searchText = buildSearchText(record);
    return record;
  });
}

/**
 * Filter normalized records by availability status, newspaper, year, and query substring.
 * @param {ReturnType<typeof normalizeRecords>} records
 * @param {{ status?: 'all' | 'available' | 'pending', periodico?: string, year?: string | number, query?: string }} [filters]
 */
export function filterRecords(
  records,
  { status = "all", periodico = "", year = "", query = "" } = {},
) {
  const q = (query || "").trim().toLowerCase();
  const yearStr = year === null || year === undefined ? "" : String(year).trim();

  return records.filter((r) => {
    if (status === "available" && !r.available) return false;
    if (status === "pending" && r.available) return false;
    if (periodico && r.periodico !== periodico) return false;

    if (yearStr) {
      if (yearStr === "Sin año") {
        if (r.calendarYear !== null) return false;
      } else if (r.calendarYear !== Number(yearStr)) {
        return false;
      }
    }

    if (q && !r.searchText.includes(q)) return false;
    return true;
  });
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const RECORD_TO_CSV_KEY = {
  Periodico: "periodico",
  Subtitulo: "subtitulo",
  Editor: "editor",
  Anio: "anio",
  Numero: "numero",
  Fecha: "fecha",
  Paginas: "paginas",
  PDF_URL: "pdfUrl",
  Wayback_Available: "available",
  Wayback_Timestamp: "waybackTimestamp",
  Wayback_URL: "waybackUrl",
  Wayback_PDF_URL: "waybackPdfUrl",
  Wayback_MimeType: "waybackMime",
  Origen: "origen",
};

/**
 * Serialize normalized records to UTF-8 BOM CSV for download.
 * @param {ReturnType<typeof normalizeRecords>} records
 * @param {string[]} [columns]
 * @returns {string}
 */
export function toCsv(records, columns = CSV_EXPORT_COLUMNS) {
  const lines = [columns.map(escapeCsvCell).join(",")];
  for (const r of records) {
    const row = columns.map((col) => {
      const prop = RECORD_TO_CSV_KEY[col] || col;
      const val = prop === "available" ? String(Boolean(r.available)) : r[prop];
      return escapeCsvCell(val);
    });
    lines.push(row.join(","));
  }
  return `\uFEFF${lines.join("\n")}\n`;
}
