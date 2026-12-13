---
type: Rule
title: "Política de Calidad y Anomalías de Fuente"
description: "Documenta la política de preservación no destructiva frente a anomalías del catálogo original de la Hemeroteca y nombres de archivo de Wayback Machine."
tags:
  - rule
  - hemeroteca
  - calidad-datos
  - "TLP:CLEAR"
sources:
  - id: dataset-hemeroteca
    resource: "/datasets/hemeroteca_completa.md"
    title: "Hemeroteca Histórica de Bolivia (1873–1942)"
  - id: script-extract
    resource: "https://github.com/andres-chirinos/archivo-asamblea/blob/main/scripts/extract.js"
    title: "Extractor DOM del catálogo de la Hemeroteca (`scripts/extract.js`)"
  - id: script-wayback
    resource: "https://github.com/andres-chirinos/archivo-asamblea/blob/main/scripts/find_wayback_pdfs.py"
    title: "Script de consulta y complementación Wayback CDX (`find_wayback_pdfs.py`)"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
---

# Política de Calidad y Anomalías de Fuente

El dataset [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md) adopta una **política de preservación fiel y no destructiva**: las anomalías originadas en el catálogo web de la Vicepresidencia (`hemeroteca.vicepresidencia.gob.bo`) o en los nombres de archivo archivados en Wayback Machine se conservan literalmente en la distribución CSV y se documentan explícitamente, evitando ediciones manuales silenciosas que romperían la trazabilidad con las fuentes primarias.[^dataset-hemeroteca][^script-extract]

## Inventario de Anomalías Preservadas

### 1. Marcadores `Subtitulo = "0"`
Siete filas contienen el valor literal `"0"` en `Subtitulo` (4 en *El Estado*, 1 en *El Comercio*, 1 en *El Tiempo* y 1 en *La Verdad*). Corresponden a marcadores de relleno del sistema gestor de contenidos original capturados textualmente por `scripts/extract.js` y deben tratarse analíticamente como subtítulo ausente.[^script-extract]

### 2. Deriva de Espaciado y Acentuación en `Editor`
En *El Estado* coexisten dos variantes ortográficas con doble espacio interno para el mismo director: `"Director y  J. Calasanz Tapia"` (263 filas) y `"Director y  J. Calasanz Tápia"` (150 filas), además de la grafía `"Jose C. Calasanz Tapia"` en *El Comercio* (164 filas) y `"Adelio Del Castilo"` en *La Razón* (69 filas). Los análisis prosopográficos o por editor deben normalizar espacios y tildes en tiempo de consulta sin sobrescribir la tabla base.

### 3. Treinta y Dos `PDF_URL` Duplicadas
Existen exactamente **32 direcciones `PDF_URL` duplicadas** (32 filas adicionales sobre 13,926 URLs únicas), con **0 filas completamente idénticas**. Entre ellas figuran pares de *El Estado* (1908) que solo difieren en `Subtitulo` (`"0"` frente a vacío) y registros de *La Verdad* (1920) con distinto `Numero` o `Fecha` enlazados al mismo archivo PDF en el portal original. Consulte [URL Original del PDF](../variables/pdf_url.md) para recomendaciones de deduplicación en análisis de archivos físicos.

### 4. Tres Nombres de Archivo No Analizables en *La Calle* (1938)
Tres filas incorporadas desde Wayback Machine (`Origen = wayback`, líneas 13539–13541 del CSV) tienen [Fecha de Publicación](../variables/fecha.md) vacía porque los nombres de archivo originales contienen errores tipográficos en el mes (`10 de septiembree de 1938.pdf`, `25 de noviembrede 1938.pdf` y `9 de septiembe de 1938.pdf`). `scripts/find_wayback_pdfs.py` rechaza intencionalmente parseos difusos para no introducir fechas erróneas, pero preserva `Anio = 1938` desde la carpeta `/webassets/docs/la-calle/1938/`.[^script-wayback]

### 5. Anomalías y Vacíos en `Numero`
Como se detalla en [Número de Ejemplar](../variables/numero.md):

* **Constante fija en *La República*:** las 1,064 filas registran `Numero = 14`.
* **Repetición en *El Diario*:** 376 filas registran `Numero = 12`.
* **Cero y valores atípicos:** `Numero = 0` en *El Norte* (21 de diciembre de 1918), y valores extremos (`28231`, `28280` en *La Verdad*; `71116` en *El Diario*).
* **Vacíos estructurales:** 767 filas de *La Calle* (`Origen = wayback`) tienen `Numero` vacío porque los archivos PDF carecen del identificador `_n-<numero>`.[^script-wayback]

## Regla de Gobernanza para Consumidores

* **No mutar el CSV base ad hoc:** cualquier corrección ortográfica, filtrado de `"0"` o deduplicación de `PDF_URL` debe ejecutarse en consultas reproducibles o cómputos declarados en [Cómputos Atestiguados](../computations/index.md).
* **Trazabilidad en actualizaciones:** si el portal fuente corrige alguno de estos defectos en un raspado futuro, el cambio se documentará en `log.md` con su nuevo resumen de perfilado.

[^dataset-hemeroteca]: Dataset maestro `hemeroteca_completa.csv`.
[^script-extract]: Scraper de captura fiel del DOM de la Hemeroteca en `scripts/extract.js`.
[^script-wayback]: Reglas estrictas de inferencia desde URL en `scripts/find_wayback_pdfs.py`.
