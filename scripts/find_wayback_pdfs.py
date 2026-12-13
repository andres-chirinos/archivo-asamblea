"""Look up and complement PDFs from data/datasets/hemeroteca_completa.csv via the Wayback Machine CDX API."""

from __future__ import annotations

import argparse
import csv
import datetime
import http.client
import json
import os
import re
import sys
import tempfile
import time
from collections import Counter, defaultdict
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlencode, urlparse, urlunparse
from urllib.request import Request, urlopen

CDX_API_URL = "https://web.archive.org/cdx/search/cdx"
USER_AGENT = "archivo-asamblea-wayback-lookup/1.0"
TARGET_PREFIXES = ("hemeroteca.vicepresidencia.gob.bo/",)
WAYBACK_COLUMNS = (
    "Wayback_Available",
    "Wayback_Timestamp",
    "Wayback_URL",
    "Wayback_PDF_URL",
    "Wayback_MimeType",
    "Origen",
)
VALID_OCTET_MIMES = frozenset({"application/octet-stream", "binary/octet-stream"})

SPANISH_WEEKDAYS = (
    "lunes",
    "martes",
    "miércoles",
    "jueves",
    "viernes",
    "sábado",
    "domingo",
)
SPANISH_MONTHS = (
    "",
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
)
SPANISH_MONTH_TO_NUM = {
    "enero": 1,
    "febrero": 2,
    "marzo": 3,
    "abril": 4,
    "mayo": 5,
    "junio": 6,
    "julio": 7,
    "agosto": 8,
    "septiembre": 9,
    "setiembre": 9,
    "octubre": 10,
    "noviembre": 11,
    "diciembre": 12,
}

CaptureRecord = dict[str, str]
UrlKey = tuple[str, str]
CaptureIndex = dict[UrlKey, CaptureRecord]


def normalize_url_key(url: str) -> UrlKey:
    """Return (host_without_www_lower, unquoted_path) for matching URLs."""
    parsed = urlparse(url.strip())
    host = (parsed.hostname or "").lower().removeprefix("www.")
    return (host, unquote(parsed.path))


def canonicalize_pdf_url(original: str) -> str:
    """Normalize a CDX original URL to canonical https without www or default ports."""
    parsed = urlparse(original.strip())
    host = (parsed.hostname or "").lower().removeprefix("www.")
    port = parsed.port
    netloc = f"{host}:{port}" if port is not None and port not in {80, 443} else host
    return urlunparse(("https", netloc, parsed.path, "", parsed.query, ""))


def build_slug_periodico_map(rows: list[dict[str, str]]) -> dict[str, str]:
    """Map /webassets/docs/<slug>/ directory slugs to Periodico display names from existing rows."""
    slug_map: dict[str, str] = {}
    for row in rows:
        periodico = (row.get("Periodico") or "").strip()
        pdf_url = (row.get("PDF_URL") or "").strip()
        if not periodico or not pdf_url:
            continue
        parts = [p for p in unquote(urlparse(pdf_url).path).strip("/").split("/") if p]
        if len(parts) >= 4 and parts[0].lower() == "webassets" and parts[1].lower() == "docs":
            slug_map.setdefault(parts[2].lower(), periodico)
    return slug_map


def format_spanish_date(year: int, month: int, day: int) -> tuple[str, str]:
    """Return (Spanish CSV date string, ISO YYYY-MM-DD) or ('', '') for invalid calendar dates."""
    try:
        dt = datetime.date(year, month, day)
    except ValueError:
        return ("", "")
    return (f"{SPANISH_WEEKDAYS[dt.weekday()]} {day} de {SPANISH_MONTHS[month]}, {year}", dt.isoformat())


def infer_metadata_from_pdf_url(
    original: str,
    slug_to_periodico: dict[str, str],
) -> tuple[dict[str, str], str]:
    """Infer Periodico, Anio, Numero, and Fecha from a Wayback PDF URL."""
    path = unquote(urlparse(original.strip()).path)
    parts = [p for p in path.strip("/").split("/") if p]

    slug = ""
    folder_year = ""
    if len(parts) >= 3 and parts[0].lower() == "webassets" and parts[1].lower() == "docs":
        slug = parts[2].lower()
        if len(parts) >= 5 and re.fullmatch(r"\d{4}", parts[3]):
            folder_year = parts[3]

    periodico = slug_to_periodico.get(slug) or (slug.replace("-", " ").title() if slug else "")
    filename = parts[-1] if parts else ""

    anio_match = re.search(r"_a-(\d+)", filename)
    num_match = re.search(r"_n-(\d+)", filename)
    numero = num_match.group(1) if num_match else ""

    fecha = ""
    iso_date = ""
    parsed_year: int | None = None

    if m := re.search(r"_f-(\d{4})-(\d{2})-(\d{2})", filename):
        parsed_year, month, day = int(m.group(1)), int(m.group(2)), int(m.group(3))
        fecha, iso_date = format_spanish_date(parsed_year, month, day)
    elif m := re.search(r"_f-(\d{2})-(\d{2})-(\d{4})", filename):
        day, month, parsed_year = int(m.group(1)), int(m.group(2)), int(m.group(3))
        fecha, iso_date = format_spanish_date(parsed_year, month, day)
    elif m := re.match(r"^(\d{1,2})\s*de\s+([a-záéíóúñ]+)\s+(?:de\s+)?(\d{4})", filename, re.IGNORECASE):
        day = int(m.group(1))
        month_num = SPANISH_MONTH_TO_NUM.get(m.group(2).lower())
        parsed_year = int(m.group(3))
        if month_num is not None:
            fecha, iso_date = format_spanish_date(parsed_year, month_num, day)

    if anio_match:
        anio = anio_match.group(1)
    elif iso_date and parsed_year is not None:
        anio = str(parsed_year)
    else:
        anio = folder_year

    sort_key_date = iso_date or (f"{folder_year}-99-99" if folder_year else "9999-99-99")
    return (
        {
            "Periodico": periodico,
            "Anio": anio,
            "Numero": numero,
            "Fecha": fecha,
        },
        sort_key_date,
    )


def is_valid_pdf_capture(statuscode: str, mimetype: str) -> bool:
    """Return True for HTTP 200 captures whose MIME type indicates a PDF payload."""
    if statuscode.strip() != "200":
        return False
    mime = mimetype.strip().lower()
    return "pdf" in mime or mime in VALID_OCTET_MIMES


def select_best_capture(captures: list[CaptureRecord]) -> CaptureRecord | None:
    """Pick the best valid PDF capture, preferring explicit PDF MIME types and latest timestamp."""
    valid = [
        c
        for c in captures
        if is_valid_pdf_capture(c.get("statuscode", ""), c.get("mimetype", ""))
    ]
    if not valid:
        return None
    return max(
        valid,
        key=lambda c: (
            1 if "pdf" in c.get("mimetype", "").lower() else 0,
            c.get("timestamp", ""),
        ),
    )


def build_wayback_urls(timestamp: str, original: str) -> tuple[str, str]:
    """Return (viewer_url, raw_id_url) for a Wayback capture."""
    return (
        f"https://web.archive.org/web/{timestamp}/{original}",
        f"https://web.archive.org/web/{timestamp}id_/{original}",
    )


def parse_cdx_json_page(payload: list[list[str]]) -> tuple[list[CaptureRecord], str | None]:
    """Parse a CDX JSON response page and extract any trailing resumeKey."""
    if len(payload) <= 1:
        return ([], None)

    header = payload[0]
    resume_key: str | None = None
    data_rows = payload[1:]

    if len(payload) >= 3 and payload[-2] == [] and len(payload[-1]) == 1:
        resume_key = payload[-1][0]
        data_rows = payload[1:-2]

    records = [
        {header[i]: row[i] if i < len(row) else "" for i in range(len(header))}
        for row in data_rows
        if row
    ]
    return (records, resume_key)


def _retry_delay(err: Exception, attempt: int) -> float:
    """Compute retry backoff delay in seconds, honoring numeric Retry-After headers."""
    if isinstance(err, HTTPError) and err.headers:
        retry_after = err.headers.get("Retry-After", "").strip()
        if retry_after.isdigit():
            return float(retry_after)
    return float(2**attempt)


def _fetch_cdx_json(
    params: list[tuple[str, str]],
    *,
    timeout: int = 60,
    max_retries: int = 5,
) -> list[list[str]]:
    """Request a JSON page from the Wayback CDX API with retries on transient errors."""
    query_url = f"{CDX_API_URL}?{urlencode(params)}"
    for attempt in range(max_retries + 1):
        req = Request(query_url, headers={"User-Agent": USER_AGENT})
        try:
            with urlopen(req, timeout=timeout) as resp:
                raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw.strip() else []
        except HTTPError as err:
            if err.code not in {429, 500, 502, 503, 504} or attempt == max_retries:
                raise
            delay = _retry_delay(err, attempt)
        except (URLError, TimeoutError, http.client.IncompleteRead, json.JSONDecodeError) as err:
            if attempt == max_retries:
                raise
            delay = _retry_delay(err, attempt)

        print(
            f"Retrying CDX request in {delay:.0f}s (attempt {attempt + 1}/{max_retries})...",
            file=sys.stderr,
        )
        time.sleep(delay)
    return []


def fetch_cdx_prefix(
    prefix: str,
    *,
    limit: int = 10000,
    timeout: int = 60,
    max_retries: int = 5,
) -> list[CaptureRecord]:
    """Fetch all HTTP 200 PDF captures matching a URL prefix from the CDX API."""
    base_params: list[tuple[str, str]] = [
        ("url", prefix),
        ("matchType", "prefix"),
        ("output", "json"),
        ("fl", "timestamp,original,mimetype,statuscode,length"),
        ("filter", "statuscode:200"),
        ("filter", r"original:.*\.[pP][dD][fF](\?.*)?$"),
        ("showResumeKey", "true"),
        ("limit", str(limit)),
    ]

    all_records: list[CaptureRecord] = []
    resume_key: str | None = None
    page = 1

    while True:
        params = list(base_params)
        if resume_key is not None:
            params.append(("resumeKey", resume_key))

        payload = _fetch_cdx_json(params, timeout=timeout, max_retries=max_retries)
        records, next_resume_key = parse_cdx_json_page(payload)
        all_records.extend(records)
        print(
            f"[{prefix}] page {page}: +{len(records)} records (total {len(all_records)})",
            file=sys.stderr,
        )

        if not next_resume_key or next_resume_key == resume_key:
            break
        resume_key = next_resume_key
        page += 1
        time.sleep(1.0)

    return all_records


def probe_domain_captures(
    domain: str,
    *,
    limit: int = 20,
    timeout: int = 60,
) -> list[CaptureRecord]:
    """Fetch a small sample of captures across a domain for diagnostics when prefix queries return empty."""
    params = [
        ("url", domain),
        ("matchType", "domain"),
        ("output", "json"),
        ("fl", "timestamp,original,mimetype,statuscode"),
        ("limit", str(limit)),
    ]
    payload = _fetch_cdx_json(params, timeout=timeout)
    records, _ = parse_cdx_json_page(payload)
    return records


def index_cdx_records(records: list[CaptureRecord]) -> tuple[CaptureIndex, CaptureIndex]:
    """Build exact-path and lowercase-path lookup indexes holding the best capture per URL."""
    exact_groups: dict[UrlKey, list[CaptureRecord]] = defaultdict(list)
    lower_groups: dict[UrlKey, list[CaptureRecord]] = defaultdict(list)

    for record in records:
        original = record.get("original", "")
        if not original:
            continue
        key = normalize_url_key(original)
        exact_groups[key].append(record)
        lower_groups[(key[0], key[1].lower())].append(record)

    exact_index = {
        key: best
        for key, group in exact_groups.items()
        if (best := select_best_capture(group)) is not None
    }
    lower_index = {
        key: best
        for key, group in lower_groups.items()
        if (best := select_best_capture(group)) is not None
    }
    return (exact_index, lower_index)


def match_pdf_url(
    pdf_url: str,
    exact_index: CaptureIndex,
    lower_index: CaptureIndex,
) -> CaptureRecord | None:
    """Match a CSV PDF_URL against exact normalized path first, then lowercase path."""
    if not pdf_url.strip():
        return None
    key = normalize_url_key(pdf_url)
    return exact_index.get(key) or lower_index.get((key[0], key[1].lower()))


def _populate_wayback_fields(row: dict[str, str], capture: CaptureRecord | None) -> None:
    """Set the 5 Wayback_* fields on a CSV row dictionary."""
    if capture is not None:
        ts = capture["timestamp"]
        orig = capture["original"]
        viewer_url, raw_url = build_wayback_urls(ts, orig)
        row["Wayback_Available"] = "true"
        row["Wayback_Timestamp"] = ts
        row["Wayback_URL"] = viewer_url
        row["Wayback_PDF_URL"] = raw_url
        row["Wayback_MimeType"] = capture.get("mimetype", "")
    else:
        row["Wayback_Available"] = "false"
        row["Wayback_Timestamp"] = ""
        row["Wayback_URL"] = ""
        row["Wayback_PDF_URL"] = ""
        row["Wayback_MimeType"] = ""


def enrich_csv_in_place(
    csv_path: Path,
    exact_index: CaptureIndex,
    lower_index: CaptureIndex,
    *,
    dry_run: bool = False,
    complement: bool = True,
) -> dict[str, object]:
    """Enrich existing rows and optionally complement missing Wayback PDFs in-place."""
    with csv_path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames is None:
            raise ValueError(f"CSV file has no header: {csv_path}")
        fieldnames = list(reader.fieldnames)
        for col in WAYBACK_COLUMNS:
            if col not in fieldnames:
                fieldnames.append(col)
        rows = list(reader)

    slug_to_periodico = build_slug_periodico_map(rows)
    seen_lower_keys: set[UrlKey] = set()
    unique_urls: set[str] = set()
    unique_matched: set[str] = set()
    matched_rows = 0
    mime_counts: Counter[str] = Counter()
    by_periodico: dict[str, dict[str, int]] = defaultdict(lambda: {"matched": 0, "total": 0})

    for row in rows:
        pdf_url = (row.get("PDF_URL") or "").strip()
        periodico = (row.get("Periodico") or "").strip() or "(sin nombre)"
        row["Origen"] = (row.get("Origen") or "").strip() or "hemeroteca"
        if pdf_url:
            unique_urls.add(pdf_url)
            key = normalize_url_key(pdf_url)
            seen_lower_keys.add((key[0], key[1].lower()))
        by_periodico[periodico]["total"] += 1

        capture = match_pdf_url(pdf_url, exact_index, lower_index)
        _populate_wayback_fields(row, capture)
        if capture is not None:
            matched_rows += 1
            if pdf_url:
                unique_matched.add(pdf_url)
            mime_counts[capture.get("mimetype", "")] += 1
            by_periodico[periodico]["matched"] += 1

    added_entries: list[tuple[str, str, str, dict[str, str]]] = []
    added_by_periodico: Counter[str] = Counter()
    added_missing_date = 0

    if complement:
        for lower_key, capture in lower_index.items():
            if lower_key in seen_lower_keys:
                continue
            orig = capture["original"]
            meta, sort_date = infer_metadata_from_pdf_url(orig, slug_to_periodico)
            pdf_url = canonicalize_pdf_url(orig)
            new_row = {col: "" for col in fieldnames}
            new_row.update(meta)
            new_row["PDF_URL"] = pdf_url
            new_row["Origen"] = "wayback"
            _populate_wayback_fields(new_row, capture)

            periodico = meta["Periodico"] or "(sin nombre)"
            added_entries.append((periodico, sort_date, pdf_url, new_row))
            added_by_periodico[periodico] += 1
            if not meta["Fecha"]:
                added_missing_date += 1

            matched_rows += 1
            unique_urls.add(pdf_url)
            unique_matched.add(pdf_url)
            mime_counts[capture.get("mimetype", "")] += 1
            by_periodico[periodico]["total"] += 1
            by_periodico[periodico]["matched"] += 1

        added_entries.sort(key=lambda item: (item[0], item[1], item[2]))
        rows.extend(item[3] for item in added_entries)

    if not dry_run:
        tmp_path: Path | None = None
        try:
            with tempfile.NamedTemporaryFile(
                mode="w",
                encoding="utf-8-sig",
                newline="",
                dir=csv_path.parent,
                prefix=f".{csv_path.stem}.",
                suffix=".tmp",
                delete=False,
            ) as tmp:
                tmp_path = Path(tmp.name)
                writer = csv.DictWriter(
                    tmp,
                    fieldnames=fieldnames,
                    lineterminator="\n",
                    extrasaction="ignore",
                )
                writer.writeheader()
                writer.writerows(rows)
            os.replace(tmp_path, csv_path)
        except BaseException:
            if tmp_path is not None and tmp_path.exists():
                tmp_path.unlink(missing_ok=True)
            raise

    total_rows = len(rows)
    return {
        "total_rows": total_rows,
        "matched_rows": matched_rows,
        "unmatched_rows": total_rows - matched_rows,
        "unique_urls": len(unique_urls),
        "unique_matched": len(unique_matched),
        "added_rows": len(added_entries),
        "added_by_periodico": dict(added_by_periodico),
        "added_missing_date": added_missing_date,
        "mime_counts": dict(mime_counts),
        "by_periodico": dict(by_periodico),
    }


def _print_summary(stats: dict[str, object], *, dry_run: bool) -> None:
    """Print a concise lookup summary to stdout."""
    mode = "DRY RUN" if dry_run else "UPDATED"
    print(f"=== Wayback Lookup Summary ({mode}) ===")
    print(
        f"Rows: {stats['matched_rows']}/{stats['total_rows']} matched "
        f"({stats['unmatched_rows']} unmatched)"
    )
    print(
        f"Complemented rows added from Wayback: {stats['added_rows']} "
        f"(by Periodico: {stats['added_by_periodico']}, missing Fecha: {stats['added_missing_date']})"
    )
    print(f"Unique PDF_URLs: {stats['unique_matched']}/{stats['unique_urls']} matched")
    print(f"MIME breakdown: {stats['mime_counts']}")

    by_periodico = stats["by_periodico"]
    if isinstance(by_periodico, dict):
        matched_papers = sorted(
            (
                (name, counts["matched"], counts["total"])
                for name, counts in by_periodico.items()
                if counts["matched"] > 0
            ),
            key=lambda item: (-item[1], item[0]),
        )
        print(f"Newspapers with >=1 Wayback match: {len(matched_papers)}/{len(by_periodico)}")
        for name, matched, total in matched_papers[:15]:
            print(f"  - {name}: {matched}/{total}")


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    """Parse CLI arguments."""
    parser = argparse.ArgumentParser(
        description="Look up PDF_URL entries in the Wayback Machine CDX API and update the CSV in-place."
    )
    parser.add_argument(
        "--csv",
        type=Path,
        default=Path("data/datasets/hemeroteca_completa.csv"),
        help="Path to CSV file (default: data/datasets/hemeroteca_completa.csv)",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=10000,
        help="CDX page size limit (default: 10000)",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=60,
        help="HTTP request timeout in seconds (default: 60)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Compute matches and print summary without modifying the CSV.",
    )
    parser.add_argument(
        "--no-complement",
        action="store_false",
        dest="complement",
        help="Only enrich existing CSV rows without appending extra Wayback PDFs.",
    )
    parser.add_argument(
        "--save-cdx",
        type=Path,
        default=None,
        help="Optional path to save fetched CDX records as JSON.",
    )
    parser.add_argument(
        "--load-cdx",
        type=Path,
        default=None,
        help="Optional path to load previously saved CDX JSON records instead of querying the network.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    """CLI entry point."""
    args = parse_args(argv)

    if args.load_cdx is not None:
        records = json.loads(args.load_cdx.read_text(encoding="utf-8"))
        print(f"Loaded {len(records)} CDX records from {args.load_cdx}", file=sys.stderr)
    else:
        records = []
        for prefix in TARGET_PREFIXES:
            records.extend(fetch_cdx_prefix(prefix, limit=args.limit, timeout=args.timeout))
        if args.save_cdx is not None:
            args.save_cdx.parent.mkdir(parents=True, exist_ok=True)
            args.save_cdx.write_text(
                json.dumps(records, ensure_ascii=False, indent=2),
                encoding="utf-8",
            )
            print(f"Saved {len(records)} CDX records to {args.save_cdx}", file=sys.stderr)

    if not records:
        print(
            "Warning: 0 PDF captures returned for target prefixes. Probing domain...",
            file=sys.stderr,
        )
        probe = probe_domain_captures("hemeroteca.vicepresidencia.gob.bo", timeout=args.timeout)
        print(f"Domain probe returned {len(probe)} sample captures: {probe[:5]}", file=sys.stderr)

    exact_index, lower_index = index_cdx_records(records)
    stats = enrich_csv_in_place(
        args.csv,
        exact_index,
        lower_index,
        dry_run=args.dry_run,
        complement=args.complement,
    )
    _print_summary(stats, dry_run=args.dry_run)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
