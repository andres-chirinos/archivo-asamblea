---
type: Rule
title: "Regla de Selección de Capturas y Complementación Wayback CDX"
description: "Formaliza el emparejamiento de URLs, la selección de la mejor captura HTTP 200 PDF/octet-stream y la complementación de ejemplares exclusivos de Wayback Machine."
tags:
  - rule
  - hemeroteca
  - wayback-machine
  - preservacion
  - "TLP:CLEAR"
sources:
  - id: dataset-hemeroteca
    resource: "/datasets/hemeroteca_completa.md"
    title: "Hemeroteca Histórica de Bolivia (1873–1942)"
  - id: var-wayback-available
    resource: "/variables/wayback_available.md"
    title: "Disponibilidad en Wayback Machine (`Wayback_Available`)"
  - id: script-wayback
    resource: "https://github.com/andres-chirinos/archivo-asamblea/blob/main/scripts/find_wayback_pdfs.py"
    title: "Script de consulta y complementación Wayback CDX (`find_wayback_pdfs.py`)"
  - id: cdx-api
    resource: "https://web.archive.org/cdx/search/cdx"
    title: "Internet Archive Wayback Machine CDX Server API"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
---

# Regla de Selección de Capturas y Complementación Wayback CDX

Esta regla documenta el procedimiento reproducible implementado en `scripts/find_wayback_pdfs.py` para auditar la preservación de ejemplares de [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md) contra la API CDX de Internet Archive y complementar el catálogo con PDFs archivados ausentes en el portal original.[^dataset-hemeroteca][^script-wayback]

## 1. Consulta al Índice CDX

Se consulta la API pública CDX de Wayback Machine bajo el prefijo `hemeroteca.vicepresidencia.gob.bo/` (`matchType=prefix`, `output=json`), solicitando `timestamp,original,mimetype,statuscode,length` con filtros remotos `statuscode:200` y extensión `.pdf` insensible a mayúsculas, paginando mediante `showResumeKey=true` hasta agotar el índice.[^cdx-api][^script-wayback]

## 2. Normalización y Emparejamiento de URLs

Para vincular las capturas CDX con las filas existentes del catálogo (`Origen = hemeroteca`), toda URL se normaliza a la clave `(host_sin_www_en_minúsculas, ruta_decodificada)` mediante `normalize_url_key`:[^script-wayback]

1. **Coincidencia exacta:** se busca primero en el índice construido sobre la ruta decodificada con distinción de mayúsculas/minúsculas (`exact_index`).
2. **Respaldo insensible a mayúsculas:** si no hay coincidencia exacta, se consulta el índice con ruta normalizada a minúsculas (`lower_index`).

Este diseño tolera diferencias de esquema (`http://` frente a `https://`), prefijo `www.` y codificación porcentual (`%20`) entre el catálogo actual y las capturas históricas archivadas.

## 3. Criterio de Validez y Selección de Mejor Captura

Una captura CDX se considera válida (`is_valid_pdf_capture`) únicamente cuando cumple simultáneamente:[^script-wayback]

* `statuscode == "200"` (se descartan redirecciones `3xx`, páginas de error `4xx`/`5xx` y respuestas vacías).
* `mimetype` contiene `"pdf"` (en minúsculas) **o** pertenece al conjunto `{"application/octet-stream", "binary/octet-stream"}`.

Cuando existen múltiples capturas válidas para una misma clave de URL, `select_best_capture` selecciona determinísticamente la captura máxima según la tupla `(prioridad_pdf, timestamp)`:

1. **Prioridad de tipo MIME:** se prefiere siempre un tipo MIME PDF explícito (`1`) sobre un `octet-stream` genérico (`0`).
2. **Desempate temporal:** ante igual prioridad MIME, se elige la captura con el `timestamp` UTC de 14 dígitos (`YYYYMMDDHHMMSS`) más reciente.

Para cada captura elegida se marca `Wayback_Available = true`, se conserva el `original` exacto devuelto por CDX (incluyendo su esquema `http://` o `https://`) y se construyen `Wayback_URL` (`.../web/<ts>/<original>`) y [URL Directa de PDF en Wayback](../variables/wayback_pdf_url.md) (`.../web/<ts>id_/<original>`). Si no existe captura válida, se asigna `Wayback_Available = false` y se dejan vacíos los campos `Wayback_*`.[^var-wayback-available]

## 4. Regla de Complementación de Capturas No Emparejadas

Cuando la ejecución incluye complementación (comportamiento por defecto, desactivable con `--no-complement`), toda clave presente en `lower_index` que no haya aparecido en el catálogo raspado se incorpora como fila adicional con `Origen = wayback`:[^script-wayback]

* `PDF_URL` se canoniza a `https://` sin `www.` ni puertos por defecto (`canonicalize_pdf_url`).
* `Periodico` se resuelve mediante el mapa `<slug> -> Periodico` aprendido de las filas de `hemeroteca` (`build_slug_periodico_map`).
* `Anio`, `Numero` y `Fecha` se infieren desde la ruta y el nombre de archivo (`_a-<anio>`, `_n-<numero>`, `_f-YYYY-MM-DD`, `_f-DD-MM-YYYY` o patrón textual español `DD de <mes> de YYYY`), dejando `Fecha` o `Numero` vacíos si el nombre de archivo no coincide con un patrón válido (nunca se inventan fechas).
* `Subtitulo`, `Editor`, `Paginas` y `Thumbnail_URL` permanecen vacíos, reflejando la ausencia de ficha editorial en el portal oficial.
* Las filas agregadas se ordenan determinísticamente por `(Periodico, fecha_iso_o_carpeta, PDF_URL)` y el archivo CSV se reescribe de forma atómica con codificación `UTF-8` con BOM y saltos de línea LF.

[^dataset-hemeroteca]: Dataset maestro enriquecido `hemeroteca_completa.csv`.
[^var-wayback-available]: Semántica del indicador booleano `Wayback_Available` y su cobertura observada.
[^script-wayback]: Implementación de referencia en `scripts/find_wayback_pdfs.py`.
[^cdx-api]: Servicio CDX Server API de Internet Archive Wayback Machine.
