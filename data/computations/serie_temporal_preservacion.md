---
type: Attested Computation
title: "Serie Temporal Histórica de Preservación (1873–1942)"
description: "Consulta DuckDB sancionada que construye la serie anual de 41 años extrayendo el año calendario canónico desde Fecha con respaldo en Anio de cuatro dígitos."
runtime: "duckdb"
parameters:
  - name: anio_inicio
    type: integer
    description: "Año calendario inicial inclusive del rango histórico (por defecto 1873)."
  - name: anio_fin
    type: integer
    description: "Año calendario final inclusive del rango histórico (por defecto 1942)."
tags:
  - computation
  - hemeroteca
  - temporal
  - preservacion
  - "TLP:CLEAR"
sources:
  - id: src-dataset
    resource: "/datasets/hemeroteca_completa.md"
    title: "Hemeroteca Histórica de Bolivia (1873–1942)"
  - id: src-regla-anio
    resource: "/rules/extraccion_anio_calendario.md"
    title: "Regla de Extracción Canónica del Año Calendario"
  - id: src-var-fecha
    resource: "/variables/fecha.md"
    title: "Fecha de Publicación (`Fecha`)"
  - id: src-var-anio
    resource: "/variables/anio.md"
    title: "Año de Publicación u Ordinal de Volumen (`Anio`)"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
---

# Serie Temporal Histórica de Preservación (1873–1942)

Calcula la serie cronológica de 41 años calendario (`1873`–`1942`) sobre [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md)[^src-dataset], implementando en SQL la [Regla de Extracción Canónica del Año Calendario](../rules/extraccion_anio_calendario.md).[^src-regla-anio]

Para cada registro se extrae primero el año de cuatro dígitos al final de [Fecha de Publicación](../variables/fecha.md)[^src-var-fecha] mediante `regexp_extract(TRIM(COALESCE(Fecha, '')), '([0-9]{4})$', 1)` y, únicamente cuando `Fecha` está vacía (los 3 registros de *La Calle* 1938), se recurre al campo [Año de Publicación u Ordinal de Volumen](../variables/anio.md)[^src-var-anio] restringido estrictamente a cadenas de cuatro dígitos (`^[0-9]{4}$`), descartando por construcción los ordinales de volumen (`1`–`13`).

*(En este bundle sin firma criptográfica local, `executor` y `attester` se omiten intencionalmente, emitiendo solo el aviso informativo `I205` en `validate.py --strict`.)*

# Computation

```sql
WITH normalizado AS (
  SELECT
    Periodico,
    CAST(Wayback_Available AS BOOLEAN) AS wayback_available,
    Origen,
    TRY_CAST(
      COALESCE(
        NULLIF(regexp_extract(TRIM(COALESCE(Fecha, '')), '([0-9]{4})$', 1), ''),
        CASE
          WHEN regexp_matches(TRIM(CAST(Anio AS VARCHAR)), '^[0-9]{4}$')
          THEN TRIM(CAST(Anio AS VARCHAR))
          ELSE NULL
        END
      ) AS INTEGER
    ) AS anio_calendario
  FROM read_csv_auto('datasets/hemeroteca_completa.csv', header = true)
)
SELECT
  anio_calendario,
  COUNT(*) AS total_ejemplares,
  COUNT(*) FILTER (WHERE wayback_available) AS disponibles_wayback,
  COUNT(*) FILTER (WHERE NOT wayback_available) AS pendientes_wayback,
  ROUND(100.0 * COUNT(*) FILTER (WHERE wayback_available) / COUNT(*), 2) AS cobertura_pct,
  COUNT(DISTINCT Periodico) AS periodicos_activos,
  COUNT(*) FILTER (WHERE Origen = 'wayback') AS complementados_wayback
FROM normalizado
WHERE anio_calendario IS NOT NULL
  AND anio_calendario BETWEEN $anio_inicio AND $anio_fin
GROUP BY anio_calendario
ORDER BY anio_calendario ASC;
```

[^src-dataset]: Dataset maestro `datasets/hemeroteca_completa.csv`.
[^src-regla-anio]: Regla metodológica para extraer el año calendario sin mezclar ordinales de volumen.
[^src-var-fecha]: Variable `Fecha` como fuente primaria del año calendario.
[^src-var-anio]: Variable `Anio` usada como respaldo solo cuando contiene exactamente cuatro dígitos.
