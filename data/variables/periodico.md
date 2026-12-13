---
type: Variable
title: "Periódico (`Periodico`)"
description: "Definición semántica Contract-First del nombre de cabecera histórica boliviana enlazada al contrato físico y al clasificador de periódicos."
resource: "/datasets/datapackage.yaml#hemeroteca_completa/Periodico"
tags:
  - variable
  - hemeroteca
  - prensa-historica
  - "TLP:CLEAR"
sources:
  - id: contrato-hemeroteca
    resource: "/datasets/datapackage.yaml"
    title: "Data Package de la Hemeroteca Histórica de Bolivia"
  - id: clasificador-periodicos
    resource: "/classifications/periodicos_bolivia.md"
    title: "Clasificador de Periódicos Históricos de Bolivia (1873–1942)"
  - id: script-wayback
    resource: "https://github.com/andres-chirinos/archivo-asamblea/blob/main/scripts/find_wayback_pdfs.py"
    title: "Script de consulta y complementación Wayback CDX (`find_wayback_pdfs.py`)"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
x-odkn:
  relations:
    - predicate: dct:conformsTo
      path: /classifications/periodicos_bolivia.md
---

# Periódico (`Periodico`)

Identifica la cabecera periodística histórica de Bolivia a la que pertenece cada ejemplar registrado en [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md).[^contrato-hemeroteca]

El tipo físico y la obligatoriedad del campo residen exclusivamente en el contrato `hemeroteca_completa.schema.json`. El catálogo controlado de las 19 cabeceras (1873–1942), sus rangos cronológicos y códigos de directorio se gobiernan en [Periódicos Históricos de Bolivia](../classifications/periodicos_bolivia.md).[^clasificador-periodicos]

## Semántica y Correspondencia con Rutas de Archivo

Los 13,958 registros del dataset se distribuyen en exactamente 19 cabeceras distintas sin valores vacíos. Cada nombre de cabecera mantiene una correspondencia biunívoca (`1:1`) con el segmento `<slug>` de la ruta `/webassets/docs/<slug>/` en [URL Original del PDF](pdf_url.md) (por ejemplo, `El Comercio` ↔ `el-comercio`, `La Calle` ↔ `la-calle`, `El Fígaro` ↔ `el-figaro`).[^clasificador-periodicos]

En registros complementados exclusivamente desde Internet Archive (`Origen = wayback`), el valor de `Periodico` se infiere determinísticamente a partir del mapa `<slug> -> Periodico` construido desde los registros originales de la hemeroteca, conforme a la función `build_slug_periodico_map` en `scripts/find_wayback_pdfs.py`.[^script-wayback]

## Consideraciones de Uso Analítico

* Para calcular totales, pendientes y porcentajes de preservación por cabecera sin duplicar lógica, utilice el cómputo sancionado [Resumen de Cobertura en Wayback Machine](../computations/resumen_cobertura_wayback.md).
* Los cambios de subtítulo o director/editor dentro de una misma cabecera (por ejemplo en *El Comercio*, *El Estado* o *La Patria*) se documentan en las columnas auxiliares del dataset y en [Política de Calidad y Anomalías de Fuente](../rules/calidad_y_anomalias_fuente.md).

[^contrato-hemeroteca]: Contrato físico del dataset (`datapackage.yaml`).
[^clasificador-periodicos]: Clasificador controlado de las 19 cabeceras históricas de Bolivia.
[^script-wayback]: Implementación de mapeo `slug -> Periodico` en `scripts/find_wayback_pdfs.py`.
