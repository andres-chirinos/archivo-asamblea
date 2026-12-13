---
type: Variable
title: "Número de Ejemplar (`Numero`)"
description: "Definición semántica Contract-First de la numeración de ejemplares, sus vacíos en registros Wayback-only y las anomalías del catálogo original."
resource: "/datasets/datapackage.yaml#hemeroteca_completa/Numero"
tags:
  - variable
  - hemeroteca
  - calidad-datos
  - "TLP:CLEAR"
sources:
  - id: contrato-hemeroteca
    resource: "/datasets/datapackage.yaml"
    title: "Data Package de la Hemeroteca Histórica de Bolivia"
  - id: regla-anomalias
    resource: "/rules/calidad_y_anomalias_fuente.md"
    title: "Política de Calidad y Anomalías de Fuente"
  - id: script-wayback
    resource: "https://github.com/andres-chirinos/archivo-asamblea/blob/main/scripts/find_wayback_pdfs.py"
    title: "Script de consulta y complementación Wayback CDX (`find_wayback_pdfs.py`)"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
---

# Número de Ejemplar (`Numero`)

Consigna el número secuencial asignado al ejemplar dentro de su cabecera en [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md).[^contrato-hemeroteca]

El tipo físico y la nulabilidad del campo residen exclusivamente en el contrato `hemeroteca_completa.schema.json`.

## Completitud y Vacíos Estructurales

* **13,191 registros poblados** (4,922 valores distintos, compuestos en su totalidad por dígitos puros).
* **767 registros vacíos**, correspondientes de forma exacta a las filas de *La Calle* incorporadas exclusivamente desde Wayback Machine (`Origen = wayback`), cuyos nombres de archivo PDF emplean fecha en español (`DD de <mes> de YYYY.pdf`) y carecen del segmento `_n-<numero>` requerido para inferir la numeración por `infer_metadata_from_pdf_url`.[^script-wayback]

## Anomalías Conocidas del Catálogo Fuente

El campo reproduce fielmente inconsistencias presentes en el catálogo de la Hemeroteca de la Vicepresidencia, documentadas en [Política de Calidad y Anomalías de Fuente](../rules/calidad_y_anomalias_fuente.md):[^regla-anomalias]

* **Constante repetida en *La República*:** la totalidad de los 1,064 registros de esta cabecera reportan `Numero = 14`.
* **Repetición masiva en *El Diario*:** 376 registros reportan `Numero = 12`.
* **Cero editorial:** existe una ocurrencia de `Numero = 0` (*El Norte*, 21 de diciembre de 1918).
* **Valores atípicos elevados:** figuran números extraordinariamente altos (`28231` y `28280` en *La Verdad*; `71116` en *El Diario*), atribuibles a errores de digitación en la catalogación original.

Por estas razones, `Numero` **no** debe emplearse como clave primaria, clave de deduplicación ni criterio único de ordenamiento cronológico; use `Fecha` junto con `PDF_URL` para identificar ejemplares individuales.[^regla-anomalias]

[^contrato-hemeroteca]: Contrato físico del dataset (`datapackage.yaml`).
[^regla-anomalias]: Registro de anomalías heredadas de la fuente primaria y política de no mutación.
[^script-wayback]: Reglas de extracción de `_n-<numero>` en `scripts/find_wayback_pdfs.py`.
