---
type: Variable
title: "Disponibilidad en Wayback Machine (`Wayback_Available`)"
description: "Definición semántica Contract-First del indicador booleano de preservación verificada en Internet Archive Wayback Machine (2,232 disponibles vs 11,726 pendientes)."
resource: "/datasets/datapackage.yaml#hemeroteca_completa/Wayback_Available"
tags:
  - variable
  - hemeroteca
  - wayback-machine
  - preservacion
  - "TLP:CLEAR"
sources:
  - id: contrato-hemeroteca
    resource: "/datasets/datapackage.yaml"
    title: "Data Package de la Hemeroteca Histórica de Bolivia"
  - id: regla-wayback
    resource: "/rules/seleccion_captura_wayback.md"
    title: "Regla de Selección de Capturas y Complementación Wayback CDX"
  - id: computo-resumen
    resource: "/computations/resumen_cobertura_wayback.md"
    title: "Resumen de Cobertura en Wayback Machine por Periódico"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
---

# Disponibilidad en Wayback Machine (`Wayback_Available`)

Indica si el documento PDF correspondiente a un ejemplar de [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md) cuenta con una captura archivada válida y verificable en Internet Archive Wayback Machine al momento de la última consulta CDX.[^contrato-hemeroteca]

El tipo físico booleano y su obligatoriedad residen exclusivamente en el contrato `hemeroteca_completa.schema.json`.

## Semántica y Estado de Preservación

* **`true` (2,232 filas — 15.99 % del catálogo):** existe al menos una captura HTTP 200 con tipo MIME PDF válido seleccionada conforme a la [Regla de Selección de Capturas y Complementación Wayback CDX](../rules/seleccion_captura_wayback.md). Comprende 1,460 registros emparejados del catálogo original (`Origen = hemeroteca`) y 772 registros recuperados exclusivamente desde Wayback (`Origen = wayback`). Todos los registros `true` tienen poblados `Wayback_Timestamp`, `Wayback_URL`, `Wayback_PDF_URL` y `Wayback_MimeType` (`application/pdf`).[^regla-wayback]
* **`false` (11,726 filas — 84.01 % del catálogo):** no se encontró ninguna captura HTTP 200 PDF válida en la API CDX para la URL normalizada del ejemplar. Representa la brecha pendiente de preservación digital (todos pertenecen a `Origen = hemeroteca` y mantienen vacíos los cuatro campos `Wayback_*` asociados).[^regla-wayback]

## Invariantes y Métricas Derivadas

La desagregación reproducible de cobertura y pendientes por cabecera se ejecuta mediante [Resumen de Cobertura en Wayback Machine por Periódico](../computations/resumen_cobertura_wayback.md), y su evolución histórica a lo largo de los 41 años del acervo mediante [Serie Temporal Histórica de Preservación](../computations/serie_temporal_preservacion.md).[^computo-resumen]

[^contrato-hemeroteca]: Contrato físico del dataset (`datapackage.yaml`).
[^regla-wayback]: Regla metodológica de filtrado HTTP 200, verificación de MIME y emparejamiento CDX.
[^computo-resumen]: Cómputo SQL sancionado de cobertura y pendientes por cabecera.
