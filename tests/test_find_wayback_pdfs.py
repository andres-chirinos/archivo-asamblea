"""Unit tests for scripts/find_wayback_pdfs.py."""

from __future__ import annotations

import csv
from pathlib import Path

from scripts.find_wayback_pdfs import (
    WAYBACK_COLUMNS,
    build_wayback_urls,
    canonicalize_pdf_url,
    enrich_csv_in_place,
    index_cdx_records,
    infer_metadata_from_pdf_url,
    is_valid_pdf_capture,
    match_pdf_url,
    normalize_url_key,
    parse_cdx_json_page,
    select_best_capture,
)


def test_normalize_url_key_variants() -> None:
    assert normalize_url_key(
        "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-estado/1905/1%20de%20enero%201905.pdf"
    ) == ("hemeroteca.vicepresidencia.gob.bo", "/webassets/docs/el-estado/1905/1 de enero 1905.pdf")

    assert normalize_url_key(
        "http://WWW.Hemeroteca.Vicepresidencia.Gob.Bo:80/webassets/docs/el-norte/1918/1%20de%20enero%201918%20Listo.pdf"
    ) == ("hemeroteca.vicepresidencia.gob.bo", "/webassets/docs/el-norte/1918/1 de enero 1918 Listo.pdf")

    assert normalize_url_key(
        "https://hemeroteca.vicepresidencia.gob.bo:443/webassets/docs/Edici%c3%b3n.pdf"
    ) == normalize_url_key(
        "http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/Edici%C3%B3n.pdf"
    )


def test_canonicalize_pdf_url() -> None:
    assert (
        canonicalize_pdf_url(
            "http://WWW.hemeroteca.vicepresidencia.gob.bo:80/webassets/docs/la-calle/1937/01%20de%20abril%20de%201937.pdf"
        )
        == "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1937/01%20de%20abril%20de%201937.pdf"
    )
    assert (
        canonicalize_pdf_url(
            "https://hemeroteca.vicepresidencia.gob.bo:443/webassets/docs/el-comercio/1878/a.pdf"
        )
        == "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-comercio/1878/a.pdf"
    )


def test_infer_metadata_from_pdf_url() -> None:
    slug_map = {
        "el-comercio": "El Comercio",
        "la-reforma": "La Reforma",
        "la-calle": "La Calle",
    }

    meta1, sort1 = infer_metadata_from_pdf_url(
        "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-comercio/1878/el-comercio_a-1_n-19_f-24-02-1878.pdf",
        slug_map,
    )
    assert meta1 == {
        "Periodico": "El Comercio",
        "Anio": "1",
        "Numero": "19",
        "Fecha": "domingo 24 de Febrero, 1878",
    }
    assert sort1 == "1878-02-24"

    meta2, sort2 = infer_metadata_from_pdf_url(
        "http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-reforma/1873/la-reforma_a-3_n-172_f-1873-01-24.pdf",
        slug_map,
    )
    assert meta2 == {
        "Periodico": "La Reforma",
        "Anio": "3",
        "Numero": "172",
        "Fecha": "viernes 24 de Enero, 1873",
    }
    assert sort2 == "1873-01-24"

    meta3, sort3 = infer_metadata_from_pdf_url(
        "http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1937/01%20de%20abril%20de%201937.pdf",
        slug_map,
    )
    assert meta3 == {
        "Periodico": "La Calle",
        "Anio": "1937",
        "Numero": "",
        "Fecha": "jueves 1 de Abril, 1937",
    }
    assert sort3 == "1937-04-01"

    meta4, _ = infer_metadata_from_pdf_url(
        "http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1937/11de%20junio%20de%201937.pdf",
        slug_map,
    )
    assert meta4["Fecha"] == "viernes 11 de Junio, 1937"

    meta5, _ = infer_metadata_from_pdf_url(
        "http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1939/10%20de%20mayo%20de%201939%20SEG-SECCION.pdf",
        slug_map,
    )
    assert meta5["Fecha"] == "miércoles 10 de Mayo, 1939"

    meta_invalid, _ = infer_metadata_from_pdf_url(
        "http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1937/30%20de%20febrero%20de%201937.pdf",
        slug_map,
    )
    assert meta_invalid == {
        "Periodico": "La Calle",
        "Anio": "1937",
        "Numero": "",
        "Fecha": "",
    }


def test_is_valid_pdf_capture_and_select_best_capture() -> None:
    assert is_valid_pdf_capture("200", "application/pdf") is True
    assert is_valid_pdf_capture("200", "application/x-pdf") is True
    assert is_valid_pdf_capture("200", "application/octet-stream") is True
    assert is_valid_pdf_capture("200", "binary/octet-stream") is True
    assert is_valid_pdf_capture("200", "text/html") is False
    assert is_valid_pdf_capture("404", "application/pdf") is False

    captures = [
        {
            "timestamp": "20240101000000",
            "original": "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/a.pdf",
            "mimetype": "text/html",
            "statuscode": "200",
        },
        {
            "timestamp": "20230501000000",
            "original": "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/a.pdf",
            "mimetype": "application/octet-stream",
            "statuscode": "200",
        },
        {
            "timestamp": "20210101000000",
            "original": "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/a.pdf",
            "mimetype": "application/pdf",
            "statuscode": "200",
        },
        {
            "timestamp": "20220601000000",
            "original": "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/a.pdf",
            "mimetype": "application/pdf",
            "statuscode": "200",
        },
        {
            "timestamp": "20250101000000",
            "original": "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/a.pdf",
            "mimetype": "application/pdf",
            "statuscode": "302",
        },
    ]
    best = select_best_capture(captures)
    assert best is not None
    assert best["timestamp"] == "20220601000000"
    assert best["mimetype"] == "application/pdf"
    assert select_best_capture([captures[0]]) is None


def test_parse_cdx_json_page() -> None:
    assert parse_cdx_json_page([]) == ([], None)
    assert parse_cdx_json_page([["timestamp", "original"]]) == ([], None)

    with_resume = [
        ["timestamp", "original", "mimetype", "statuscode"],
        ["20220101120000", "https://example.org/a.pdf", "application/pdf", "200"],
        [],
        ["NEXT_KEY_123"],
    ]
    records, resume_key = parse_cdx_json_page(with_resume)
    assert resume_key == "NEXT_KEY_123"
    assert records == [
        {
            "timestamp": "20220101120000",
            "original": "https://example.org/a.pdf",
            "mimetype": "application/pdf",
            "statuscode": "200",
        }
    ]

    without_resume = [
        ["timestamp", "original", "mimetype", "statuscode"],
        ["20220101120000", "https://example.org/a.pdf", "application/pdf", "200"],
    ]
    records, resume_key = parse_cdx_json_page(without_resume)
    assert resume_key is None
    assert len(records) == 1


def test_match_pdf_url_exact_and_case_fallback() -> None:
    cdx_records = [
        {
            "timestamp": "20220301010203",
            "original": "http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-norte/1918/1%20de%20enero%201918%20Listo.pdf",
            "mimetype": "application/pdf",
            "statuscode": "200",
        },
        {
            "timestamp": "20220302010203",
            "original": "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-patria/1880/CaseTest.pdf",
            "mimetype": "application/pdf",
            "statuscode": "200",
        },
    ]
    exact_idx, lower_idx = index_cdx_records(cdx_records)

    m1 = match_pdf_url(
        "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-norte/1918/1%20de%20enero%201918%20Listo.pdf",
        exact_idx,
        lower_idx,
    )
    assert m1 is not None
    assert m1["timestamp"] == "20220301010203"

    m2 = match_pdf_url(
        "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-patria/1880/casetest.pdf",
        exact_idx,
        lower_idx,
    )
    assert m2 is not None
    assert m2["timestamp"] == "20220302010203"

    assert (
        match_pdf_url(
            "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-patria/1880/missing.pdf",
            exact_idx,
            lower_idx,
        )
        is None
    )


def test_enrich_csv_in_place_complement_and_idempotency(tmp_path: Path) -> None:
    csv_path = tmp_path / "hemeroteca.csv"
    original_header = [
        "Periodico",
        "Subtitulo",
        "Editor",
        "Anio",
        "Numero",
        "Fecha",
        "Paginas",
        "PDF_URL",
        "Thumbnail_URL",
    ]
    rows = [
        [
            "La Calle",
            "Diario político y comercial",
            "",
            "1936",
            "1",
            "jueves 9 de Enero, 1936",
            "8",
            "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1936/9%20de%20enero%20de%201936.pdf",
            "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1936/thumbs/9.jpg",
        ],
        [
            "El Estado",
            "Oficial",
            "",
            "1",
            "4",
            "martes 20",
            "4",
            "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-estado/1905/missing.pdf",
            "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/el-estado/1905/thumbs/missing.jpg",
        ],
    ]
    with csv_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(original_header)
        writer.writerows(rows)

    cdx_records = [
        {
            "timestamp": "20230512143022",
            "original": "http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1936/9%20de%20enero%20de%201936.pdf",
            "mimetype": "application/pdf",
            "statuscode": "200",
        },
        {
            "timestamp": "20240224080133",
            "original": "http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1937/01%20de%20abril%20de%201937.pdf",
            "mimetype": "application/pdf",
            "statuscode": "200",
        },
    ]
    exact_idx, lower_idx = index_cdx_records(cdx_records)

    # Without complement: only enriches existing 2 rows
    stats_no_comp = enrich_csv_in_place(csv_path, exact_idx, lower_idx, complement=False)
    assert stats_no_comp["total_rows"] == 2
    assert stats_no_comp["matched_rows"] == 1
    assert stats_no_comp["added_rows"] == 0

    # With complement: adds 1 missing Wayback row, preserves existing Origen="hemeroteca"
    stats1 = enrich_csv_in_place(csv_path, exact_idx, lower_idx, complement=True)
    assert stats1["total_rows"] == 3
    assert stats1["matched_rows"] == 2
    assert stats1["unmatched_rows"] == 1
    assert stats1["added_rows"] == 1

    # Second run is idempotent: no duplicate row added, Origen="wayback" preserved
    stats2 = enrich_csv_in_place(csv_path, exact_idx, lower_idx, complement=True)
    assert stats2["total_rows"] == 3
    assert stats2["matched_rows"] == 2
    assert stats2["added_rows"] == 0

    raw_bytes = csv_path.read_bytes()
    assert raw_bytes.startswith(b"\xef\xbb\xbfPeriodico,")

    with csv_path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        assert reader.fieldnames == original_header + list(WAYBACK_COLUMNS)
        out_rows = list(reader)

    assert len(out_rows) == 3
    viewer_url, raw_url = build_wayback_urls(
        "20230512143022",
        "http://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1936/9%20de%20enero%20de%201936.pdf",
    )
    assert out_rows[0]["Wayback_Available"] == "true"
    assert out_rows[0]["Wayback_URL"] == viewer_url
    assert out_rows[0]["Wayback_PDF_URL"] == raw_url
    assert out_rows[0]["Origen"] == "hemeroteca"

    assert out_rows[1]["Wayback_Available"] == "false"
    assert out_rows[1]["Origen"] == "hemeroteca"

    assert out_rows[2]["Periodico"] == "La Calle"
    assert out_rows[2]["Anio"] == "1937"
    assert out_rows[2]["Fecha"] == "jueves 1 de Abril, 1937"
    assert out_rows[2]["PDF_URL"] == (
        "https://hemeroteca.vicepresidencia.gob.bo/webassets/docs/la-calle/1937/01%20de%20abril%20de%201937.pdf"
    )
    assert out_rows[2]["Wayback_Available"] == "true"
    assert out_rows[2]["Wayback_Timestamp"] == "20240224080133"
    assert out_rows[2]["Origen"] == "wayback"
