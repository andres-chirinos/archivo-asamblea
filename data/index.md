---
okf_version: "0.3"
title: "Archivo Asamblea — Hemeroteca Histórica de Bolivia"
description: "Catálogo abierto de prensa histórica boliviana (1873–1942) extraído de la Hemeroteca de la Vicepresidencia y complementado con preservación PDF en Wayback Machine."
license: "CC-BY-4.0"
x-odkn:
  base_uri: https://andres-chirinos.github.io/archivo-asamblea/
  tlp_ceiling: TLP:CLEAR
  prefixes:
    dct: http://purl.org/dc/terms/
    dcat: http://www.w3.org/ns/dcat#
    skos: http://www.w3.org/2004/02/skos/core#
    prov: http://www.w3.org/ns/prov#
  type_map:
    Classification: data
    Crosswalk: data
---

# Archivo Asamblea — Hemeroteca Histórica de Bolivia

Catálogo abierto y autoexplicativo de prensa histórica boliviana (1873–1942) estructurado bajo el perfil ODKN v0.4 sobre OKF v0.3, con contratos tabulares Frictionless, clasificaciones controladas, semántica de variables, reglas metodológicas y cómputos atestiguados.

## Datasets
* [Catálogo Completo de la Hemeroteca Histórica de Bolivia (1873–1942)](datasets/hemeroteca_completa.md) - Inventario de 13 958 ejemplares de 19 periódicos bolivianos con estado de preservación PDF en Wayback Machine.

## Clasificaciones
* [Catálogo de Periódicos Históricos de Bolivia](classifications/periodicos_bolivia.md) - Lista controlada de los 19 títulos de prensa histórica, sus identificadores slug y su cobertura temporal.
* [Origen del Registro Catalográfico](classifications/origen_registro.md) - Lista controlada de fuentes de ingreso de registros (`hemeroteca` y `wayback`).

## Variables
* [Periódico](variables/periodico.md) - Título canónico del periódico histórico vinculado al catálogo controlado de 19 cabeceras.
* [Año (`Anio`)](variables/anio.md) - Campo numérico sobrecargado en origen entre ordinal de volumen editorial (1–13) y año calendario (1905–1942).
* [Fecha](variables/fecha.md) - Fecha de publicación textual en español según el catálogo de origen.
* [Número de Ejemplar](variables/numero.md) - Numeración correlativa del ejemplar y anomalías documentadas de fuente.
* [Origen](variables/origen.md) - Procedencia del registro (`hemeroteca` o `wayback`) vinculada a su clasificación controlada.
* [Disponibilidad en Wayback Machine](variables/wayback_available.md) - Indicador booleano de preservación verificada del PDF en Internet Archive.
* [URL del PDF de Origen](variables/pdf_url.md) - Dirección canónica del documento PDF en `hemeroteca.vicepresidencia.gob.bo`.
* [URL Directa del PDF en Wayback Machine](variables/wayback_pdf_url.md) - Enlace directo `id_` al archivo PDF preservado en Internet Archive.

## Cómputos Atestiguados
* [Resumen de Cobertura en Wayback Machine por Periódico](computations/resumen_cobertura_wayback.md) - Consulta DuckDB para calcular totales, preservados, pendientes, cobertura porcentual y desglose por origen.
* [Serie Temporal de Preservación (1873–1942)](computations/serie_temporal_preservacion.md) - Consulta DuckDB que construye la serie anual de 41 años calendario aplicando la regla de extracción de año.

## Reglas Metodológicas
* [Extracción del Año Calendario Canónico](rules/extraccion_anio_calendario.md) - Algoritmo determinístico para derivar el año calendario evitando confundir ordinales de volumen en `Anio`.
* [Selección y Complementación de Capturas en Wayback Machine](rules/seleccion_captura_wayback.md) - Reglas de emparejamiento CDX, priorización de capturas HTTP 200 y anexado de ejemplares recuperados.
* [Calidad de Datos y Preservación de Anomalías de Fuente](rules/calidad_y_anomalias_fuente.md) - Política no destructiva sobre placeholders, duplicados de `PDF_URL` y erratas heredadas del catálogo original.
