---
type: Variable
title: "URL Original del PDF (`PDF_URL`)"
description: "Definición semántica Contract-First de la URL original del PDF en la Hemeroteca de la Vicepresidencia y documentación de las 32 URLs duplicadas."
resource: "/datasets/datapackage.yaml#hemeroteca_completa/PDF_URL"
tags:
  - variable
  - hemeroteca
  - procedencia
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

# URL Original del PDF (`PDF_URL`)

Almacena la dirección HTTPS canónica del archivo PDF digitalizado en el portal de la Hemeroteca de la Vicepresidencia de Bolivia (`https://hemeroteca.vicepresidencia.gob.bo/...`) para cada fila de [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md).[^contrato-hemeroteca]

El tipo físico URI y la obligatoriedad del campo residen exclusivamente en el contrato `hemeroteca_completa.schema.json`.

## Estructura Canónica de Rutas

Las 13,958 filas presentan una URL HTTPS terminada en `.pdf` bajo el dominio `hemeroteca.vicepresidencia.gob.bo`, estructurada sistemáticamente como:

`/webassets/docs/<slug>/<anio_o_subcarpeta>/<archivo>.pdf`

En esta jerarquía, `<slug>` identifica unívocamente a una de las 19 cabeceras documentadas en [Periódico](periodico.md) y el nombre de archivo suele codificar metadatos auxiliares (`_a-<anio>`, `_n-<numero>`, `_f-<fecha>` o fecha en español) aprovechados por `scripts/find_wayback_pdfs.py` al normalizar y complementar capturas de Wayback Machine.[^script-wayback]

## Duplicados en Catálogo Fuente

El dataset contiene **13,926 URLs distintas** sobre 13,958 filas: existen exactamente **32 `PDF_URL` duplicadas** (32 filas adicionales, con cero filas idénticas en todas sus columnas). Estos casos provienen del propio catálogo oficial —por ejemplo, pares de *El Estado* (1908) que difieren únicamente en `Subtitulo` (`"0"` frente a vacío), o registros de *La Verdad* (1920) con distinto `Numero`/`Fecha` que apuntan al mismo archivo PDF.[^regla-anomalias]

Siguiendo la [Política de Calidad y Anomalías de Fuente](../rules/calidad_y_anomalias_fuente.md), las 32 filas duplicadas por `PDF_URL` se preservan sin eliminación destructiva para mantener paridad auditable con la fuente; los análisis orientados a archivos físicos únicos deben deduplicar explícitamente sobre `PDF_URL` normalizada.[^regla-anomalias]

[^contrato-hemeroteca]: Contrato físico del dataset (`datapackage.yaml`).
[^regla-anomalias]: Documentación de URLs duplicadas en la Hemeroteca y criterio de preservación no destructiva.
[^script-wayback]: Normalización y canonización HTTPS de `PDF_URL` en `scripts/find_wayback_pdfs.py`.
