---
type: Dataset
title: "Catálogo Completo de la Hemeroteca Histórica de Bolivia (1873–1942)"
description: "Registro bibliográfico de 13 958 ejemplares de 19 periódicos históricos bolivianos (1873–1942) extraídos de la Hemeroteca de la Vicepresidencia y complementados con preservación PDF en Wayback Machine."
resource: "/datasets/hemeroteca_completa.csv"
tags:
  - hemeroteca
  - prensa-historica
  - bolivia
  - wayback-machine
  - "TLP:CLEAR"
sources:
  - id: dp-hemeroteca
    resource: "/datasets/datapackage.yaml"
    title: "Data Package de Archivo Asamblea — Hemeroteca Histórica de Bolivia"
  - id: hemeroteca-vp
    resource: "https://hemeroteca.vicepresidencia.gob.bo/"
    title: "Hemeroteca de la Vicepresidencia del Estado Plurinacional de Bolivia"
  - id: wayback-cdx
    resource: "https://web.archive.org/cdx/search/cdx"
    title: "Internet Archive Wayback Machine CDX API"
  - id: regla-anio
    resource: "/rules/extraccion_anio_calendario.md"
    title: "Extracción del Año Calendario Canónico"
  - id: regla-wayback
    resource: "/rules/seleccion_captura_wayback.md"
    title: "Selección y Complementación de Capturas en Wayback Machine"
  - id: regla-calidad
    resource: "/rules/calidad_y_anomalias_fuente.md"
    title: "Calidad de Datos y Preservación de Anomalías de Fuente"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
x-odkn:
  coverage:
    temporal:
      start: "1873-01-24"
      end: "1942-06-30"
  metadata:
    - path: /datasets/datapackage.yaml
      sha256: 50141fa39e2b78cebedb2efb89d9475393c38c337f60e777cce97edfd8c0b08a
      standard: datapackage/2.0
  contracts:
    - path: /datasets/hemeroteca_completa.schema.json
      sha256: f930e0cdef3c01a7d871146bf05f2b7297f34ff6226344752ebae51c1174542e
      standard: tableschema/2.0
  distributions:
    - path: /datasets/hemeroteca_completa.csv
      sha256: fca510ced423918757c3ad0c44dea75c7813390ff51ab8b702666a7e6c6c95ae
      media_type: text/csv
      format: csv
      byte_size: 4736233
  lineage:
    - relation: prov:wasDerivedFrom
      ref: https://hemeroteca.vicepresidencia.gob.bo/
      title: "Hemeroteca de la Vicepresidencia del Estado Plurinacional de Bolivia"
    - relation: prov:wasDerivedFrom
      ref: https://web.archive.org/cdx/search/cdx
      title: "Internet Archive Wayback Machine CDX API"
    - relation: prov:wasGeneratedBy
      ref: https://github.com/andres-chirinos/archivo-asamblea/blob/main/scripts/extract.js
      engine: javascript
      job: extract_hemeroteca_dom
      repository: https://github.com/andres-chirinos/archivo-asamblea
    - relation: prov:wasGeneratedBy
      ref: https://github.com/andres-chirinos/archivo-asamblea/blob/main/scripts/find_wayback_pdfs.py
      engine: python
      job: enrich_and_complement_wayback_cdx
      repository: https://github.com/andres-chirinos/archivo-asamblea
  relations:
    - predicate: dct:spatial
      ref: https://www.wikidata.org/wiki/Q750
    - predicate: dcat:theme
      ref: https://www.wikidata.org/wiki/Q11032
    - predicate: dcat:theme
      ref: https://www.wikidata.org/wiki/Q166118
---

# Catálogo Completo de la Hemeroteca Histórica de Bolivia (1873–1942)

Este conjunto de datos reúne el inventario bibliográfico de **13 958 ejemplares** correspondientes a **19 periódicos históricos de Bolivia**, cubriendo 41 años calendario efectivos entre el 24 de enero de 1873 y el 30 de junio de 1942.[^dp-hemeroteca]

## Contexto y Cobertura

La base catalográfica combina dos fuentes complementarias:

- **13 186 registros (`Origen = hemeroteca`)** capturados directamente de la Hemeroteca de la Vicepresidencia del Estado Plurinacional de Bolivia, con metadatos editoriales, enlace al PDF original y miniatura de portada.[^hemeroteca-vp]
- **772 registros (`Origen = wayback`)** recuperados exclusivamente mediante consultas al índice CDX de Internet Archive Wayback Machine sobre el prefijo `hemeroteca.vicepresidencia.gob.bo/`, principalmente ejemplares de *La Calle* (767), *El Comercio* (3) y *La Reforma* (2) que ya no figuraban en el listado web activo.[^wayback-cdx]

En total, **2 232 ejemplares (15,99 %)** cuentan con una captura HTTP 200 verificada en formato `application/pdf` en Wayback Machine, mientras que **11 726 ejemplares** permanecen pendientes de preservación web.[^regla-wayback]

## Contrato Físico, Variables y Clasificaciones

La estructura física de las 15 columnas, sus tipos de datos y restricciones sintácticas se declaran exclusivamente en el contrato tabular (`hemeroteca_completa.schema.json`) y su paquete (`datapackage.yaml`), sin duplicación en Markdown.[^dp-hemeroteca]

- Para la semántica de negocio de los campos clave, consultar el [índice de variables](../variables/index.md).
- Para las listas controladas de cabeceras y fuentes de procedencia, consultar [Catálogo de Periódicos Históricos de Bolivia](../classifications/periodicos_bolivia.md) y [Origen del Registro Catalográfico](../classifications/origen_registro.md).

## Reglas Metodológicas y Calidad de Datos

Al analizar o agregar este catálogo se deben aplicar las reglas documentadas en el bundle:

- **Año calendario vs. volumen editorial:** la columna `Anio` combina ordinales de volumen (`1`–`13`) y años calendario de cuatro dígitos (`1905`–`1942`); usar la regla [Extracción del Año Calendario Canónico](../rules/extraccion_anio_calendario.md) para toda serie temporal.[^regla-anio]
- **Emparejamiento y selección Wayback:** las reglas de normalización de URLs, selección de capturas HTTP 200 y anexado de registros se formalizan en [Selección y Complementación de Capturas en Wayback Machine](../rules/seleccion_captura_wayback.md).[^regla-wayback]
- **Anomalías preservadas de fuente:** el archivo conserva sin alteración destructiva valores heredados como `Subtitulo = "0"`, variantes ortográficas en `Editor`, 32 `PDF_URL` duplicadas, `Numero = 14` constante en *La República* y 3 fechas vacías de *La Calle* (1938); ver [Calidad de Datos y Preservación de Anomalías de Fuente](../rules/calidad_y_anomalias_fuente.md).[^regla-calidad]

## Cómputos Sancionados

- [Resumen de Cobertura en Wayback Machine por Periódico](../computations/resumen_cobertura_wayback.md)
- [Serie Temporal de Preservación (1873–1942)](../computations/serie_temporal_preservacion.md)

[^dp-hemeroteca]: Data Package (`datapackage.yaml`) y Table Schema (`hemeroteca_completa.schema.json`) del catálogo completo.
[^hemeroteca-vp]: Catálogo digital público de la Hemeroteca de la Vicepresidencia de Bolivia (`hemeroteca.vicepresidencia.gob.bo`).
[^wayback-cdx]: Índice CDX de Internet Archive Wayback Machine consultado por `scripts/find_wayback_pdfs.py`.
[^regla-anio]: Regla metodológica para derivar el año calendario canónico a partir de `Fecha` y `Anio`.
[^regla-wayback]: Regla metodológica de selección de capturas HTTP 200 y complementación desde Wayback Machine.
[^regla-calidad]: Inventario y política de preservación de anomalías de origen en `hemeroteca_completa.csv`.
