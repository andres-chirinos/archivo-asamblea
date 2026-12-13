---
type: Variable
title: "Año de Publicación u Ordinal de Volumen (`Anio`)"
description: "Definición semántica Contract-First del campo Anio, documentando su sobrecarga entre ordinales de volumen (1–13) y años calendario (1905–1942)."
resource: "/datasets/datapackage.yaml#hemeroteca_completa/Anio"
tags:
  - variable
  - hemeroteca
  - calidad-datos
  - "TLP:CLEAR"
sources:
  - id: contrato-hemeroteca
    resource: "/datasets/datapackage.yaml"
    title: "Data Package de la Hemeroteca Histórica de Bolivia"
  - id: regla-anio-calendario
    resource: "/rules/extraccion_anio_calendario.md"
    title: "Regla de Extracción Canónica del Año Calendario"
  - id: lib-hemeroteca
    resource: "https://github.com/andres-chirinos/archivo-asamblea/blob/main/src/lib/hemeroteca.js"
    title: "Biblioteca compartida de normalización y series temporales (`src/lib/hemeroteca.js`)"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
---

# Año de Publicación u Ordinal de Volumen (`Anio`)

Registra el valor numérico consignado bajo la etiqueta «Año» en el catálogo original de [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md) o inferido desde el nombre de archivo en los registros complementados desde Wayback Machine.[^contrato-hemeroteca]

El tipo físico y los límites numéricos del campo residen exclusivamente en el contrato `hemeroteca_completa.schema.json`.

## Sobrecarga Semántica Crítica

Aunque el campo contiene dígitos puros en el 100 % de las 13,958 filas (38 valores distintos entre `1` y `1942`), mezcla dos conceptos históricos incompatibles heredados del catalogado original:

* **Ordinal de volumen o año de existencia editorial (`1`–`13`):** presente en **6,237 filas** (5,354 valores de un dígito y 883 de dos dígitos). Corresponde a la convención hemerográfica clásica («Año I», «Año XII» de publicación del diario) y **no** representa un año calendario.
* **Año calendario gregoriano de cuatro dígitos (`1905`–`1942`):** presente en **7,721 filas**, incluyendo registros catalogados con el año calendario explícito y filas complementadas desde Wayback Machine cuyo año se extrajo de la fecha o de la carpeta `/webassets/docs/<slug>/<YYYY>/`.[^regla-anio-calendario]

## Regla de Consumo Obligatoria

Los consumidores analíticos **nunca** deben agrupar, filtrar ni graficar series temporales directamente sobre `Anio`, ya que mezclarían ordinales (`1`–`13`) con años calendario (`1905`–`1942`) y excluirían el periodo 1873–1904.

Para derivar el año calendario canónico de cada ejemplar se debe aplicar obligatoriamente la [Regla de Extracción Canónica del Año Calendario](../rules/extraccion_anio_calendario.md), implementada en `extractCalendarYear` de `src/lib/hemeroteca.js`[^lib-hemeroteca] y materializada en SQL mediante [Serie Temporal Histórica de Preservación](../computations/serie_temporal_preservacion.md).[^regla-anio-calendario]

[^contrato-hemeroteca]: Contrato físico del dataset (`datapackage.yaml`).
[^regla-anio-calendario]: Regla metodológica para distinguir ordinales de volumen y extraer el año calendario canónico.
[^lib-hemeroteca]: Función `extractCalendarYear` en `src/lib/hemeroteca.js`.
