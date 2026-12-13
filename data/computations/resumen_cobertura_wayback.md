---
type: Attested Computation
title: "Resumen de Cobertura en Wayback Machine por Periódico"
description: "Consulta DuckDB sancionada que calcula por cabecera el total de ejemplares, disponibles en Wayback, pendientes, porcentaje de cobertura y desglose por origen."
runtime: "duckdb"
parameters:
  - name: periodico_filtro
    type: string
    description: "Nombre exacto del periódico para acotar el cálculo; cadena vacía ('') para incluir las 19 cabeceras."
tags:
  - computation
  - hemeroteca
  - wayback-machine
  - "TLP:CLEAR"
sources:
  - id: src-dataset
    resource: "/datasets/hemeroteca_completa.md"
    title: "Hemeroteca Histórica de Bolivia (1873–1942)"
  - id: src-periodicos
    resource: "/classifications/periodicos_bolivia.md"
    title: "Clasificador de Periódicos Históricos de Bolivia (1873–1942)"
  - id: src-origen
    resource: "/classifications/origen_registro.md"
    title: "Clasificador de Origen de Registro del Catálogo"
  - id: src-regla-wayback
    resource: "/rules/seleccion_captura_wayback.md"
    title: "Regla de Selección de Capturas y Complementación Wayback CDX"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
---

# Resumen de Cobertura en Wayback Machine por Periódico

Agrega el estado de preservación digital de [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md)[^src-dataset] por cada cabecera definida en [Periódicos Históricos de Bolivia](../classifications/periodicos_bolivia.md)[^src-periodicos], diferenciando la procedencia de los registros según [Origen de Registro del Catálogo](../classifications/origen_registro.md)[^src-origen] y la disponibilidad determinada bajo [Regla de Selección de Capturas y Complementación Wayback CDX](../rules/seleccion_captura_wayback.md).[^src-regla-wayback]

El ordenamiento prioriza los periódicos con mayor número de ejemplares pendientes de preservación (`pendientes_wayback DESC, periodico ASC`), reproduciendo el balance operativo presentado en la aplicación web *Avisario*.

*(En este bundle sin firma criptográfica local, `executor` y `attester` se omiten intencionalmente, emitiendo solo el aviso informativo `I205` en `validate.py --strict`.)*

# Computation

```sql
WITH base AS (
  SELECT
    Periodico,
    CAST(Wayback_Available AS BOOLEAN) AS wayback_available,
    Origen
  FROM read_csv_auto('datasets/hemeroteca_completa.csv', header = true)
  WHERE COALESCE($periodico_filtro, '') = '' OR Periodico = $periodico_filtro
)
SELECT
  Periodico AS periodico,
  COUNT(*) AS total_ejemplares,
  COUNT(*) FILTER (WHERE wayback_available) AS disponibles_wayback,
  COUNT(*) FILTER (WHERE NOT wayback_available) AS pendientes_wayback,
  ROUND(100.0 * COUNT(*) FILTER (WHERE wayback_available) / COUNT(*), 2) AS cobertura_pct,
  COUNT(*) FILTER (WHERE Origen = 'hemeroteca') AS origen_hemeroteca,
  COUNT(*) FILTER (WHERE Origen = 'wayback') AS origen_wayback,
  COUNT(*) FILTER (WHERE wayback_available AND Origen = 'hemeroteca') AS disponibles_origen_hemeroteca
FROM base
GROUP BY Periodico
ORDER BY pendientes_wayback DESC, periodico ASC;
```

[^src-dataset]: Dataset maestro `datasets/hemeroteca_completa.csv`.
[^src-periodicos]: Clasificador de las 19 cabeceras históricas bolivianas.
[^src-origen]: Clasificador controlado de valores `hemeroteca` y `wayback`.
[^src-regla-wayback]: Regla metodológica de verificación y complementación en Wayback CDX.
