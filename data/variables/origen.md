---
type: Variable
title: "Origen del Registro (`Origen`)"
description: "Definición semántica Contract-First que distingue los registros extraídos del catálogo de la Hemeroteca (13,186) de los recuperados desde Wayback CDX (772)."
resource: "/datasets/datapackage.yaml#hemeroteca_completa/Origen"
tags:
  - variable
  - hemeroteca
  - procedencia
  - "TLP:CLEAR"
sources:
  - id: contrato-hemeroteca
    resource: "/datasets/datapackage.yaml"
    title: "Data Package de la Hemeroteca Histórica de Bolivia"
  - id: clasificador-origen
    resource: "/classifications/origen_registro.md"
    title: "Clasificador de Origen de Registro del Catálogo"
  - id: regla-wayback
    resource: "/rules/seleccion_captura_wayback.md"
    title: "Regla de Selección de Capturas y Complementación Wayback CDX"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
x-odkn:
  relations:
    - predicate: dct:conformsTo
      path: /classifications/origen_registro.md
---

# Origen del Registro (`Origen`)

Identifica la fuente de incorporación de cada fila dentro de [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md).[^contrato-hemeroteca]

El tipo físico y el conjunto enumerado de valores residen exclusivamente en el contrato `hemeroteca_completa.schema.json`. El significado formal de cada código se gobierna mediante [Origen de Registro del Catálogo](../classifications/origen_registro.md).[^clasificador-origen]

## Categorías y Distribución Observada

* **`hemeroteca` (13,186 filas):** registros recolectados directamente del listado web de `hemeroteca.vicepresidencia.gob.bo`. Conservan metadatos editoriales completos cuando están presentes en el portal (`Paginas`, `Thumbnail_URL`, y opcionalmente `Subtitulo` y `Editor`). De ellos, 1,460 tienen copia PDF verificada en Wayback Machine y 11,726 permanecen pendientes de preservación.[^clasificador-origen]
* **`wayback` (772 filas):** registros que no figuraban en el raspado del portal oficial, pero fueron descubiertos y complementados exclusivamente a partir de capturas HTTP 200 PDF indexadas en la API CDX de Wayback Machine (767 de *La Calle*, 3 de *El Comercio* y 2 de *La Reforma*). Por construcción, todas estas filas tienen `Wayback_Available = true`, carecen de `Paginas` y `Thumbnail_URL`, e infieren sus metadatos bibliográficos desde la URL original según la [Regla de Selección de Capturas y Complementación Wayback CDX](../rules/seleccion_captura_wayback.md).[^regla-wayback]

## Uso Analítico

Separar `Origen = hemeroteca` de `Origen = wayback` es indispensable al evaluar la completitud de columnas opcionales (`Paginas`, `Thumbnail_URL`, `Numero`) y al auditar qué porción de la cobertura archivística proviene de respaldo directo del catálogo oficial frente a descubrimiento exclusivo en Internet Archive, tal como desagrega [Resumen de Cobertura en Wayback Machine](../computations/resumen_cobertura_wayback.md).

[^contrato-hemeroteca]: Contrato físico del dataset (`datapackage.yaml`).
[^clasificador-origen]: Clasificador controlado de códigos de procedencia `hemeroteca` y `wayback`.
[^regla-wayback]: Regla de complementación de capturas no emparejadas de Wayback CDX.
