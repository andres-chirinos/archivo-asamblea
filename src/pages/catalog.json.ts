import fs from "node:fs";
import path from "node:path";
import { encodeCompactCatalog, normalizeRecords, parseCsv } from "../lib/hemeroteca.js";

export const prerender = true;

export function GET() {
  const csvPath = path.resolve(process.cwd(), "data", "datasets", "hemeroteca_completa.csv");
  const csvText = fs.readFileSync(csvPath, "utf8");
  const records = normalizeRecords(parseCsv(csvText));
  const payload = encodeCompactCatalog(records);

  return new Response(JSON.stringify(payload), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}
