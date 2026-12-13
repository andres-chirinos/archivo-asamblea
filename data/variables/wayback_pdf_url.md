---
type: Variable
title: "URL Directa de PDF en Wayback (`Wayback_PDF_URL`)"
description: "Definición semántica Contract-First de la URL directa con modificador id_ para descarga y visualización de PDFs archivados en Wayback Machine."
resource: "/datasets/datapackage.yaml#hemeroteca_completa/Wayback_PDF_URL"
tags:
  - variable
  - hemeroteca
  - wayback-machine
  - "TLP:CLEAR"
sources:
  - id: contrato-hemeroteca
    resource: "/datasets/datapackage.yaml"
    title: "Data Package de la Hemeroteca Histórica de Bolivia"
  - id: regla-wayback
    resource: "/rules/seleccion_captura_wayback.md"
    title: "Regla de Selección de Capturas y Complementación Wayback CDX"
  - id: script-wayback
    resource: "https://github.com/andres-chirinos/archivo-asamblea/blob/main/scripts/find_wayback_pdfs.py"
    title: "Script de consulta y complementación Wayback CDX (`find_wayback_pdfs.py`)"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
---

# URL Directa de PDF en Wayback (`Wayback_PDF_URL`)

Proporciona la dirección de recuperación directa del flujo binario PDF archivado en Internet Archive Wayback Machine mediante el modificador de identidad (`id_`) para los ejemplares preservados de [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md).[^contrato-hemeroteca]

El tipo físico URI y la nulabilidad del campo residen exclusivamente en el contrato `hemeroteca_completa.schema.json`.

## Formato `id_` frente a `Wayback_URL`

Cuando `Wayback_Available = true`, el pipeline `build_wayback_urls` de `scripts/find_wayback_pdfs.py` sintetiza dos direcciones complementarias a partir del par `(Wayback_Timestamp, original)` devuelto por la API CDX:[^script-wayback]

* **`Wayback_PDF_URL`** (`https://web.archive.org/web/<timestamp>id_/<original>`): devuelve el archivo PDF crudo sin la barra de navegación ni la reescritura HTML de Wayback Machine. Es la URL utilizada por el visor embebido (paneles simple y dual del *Avisario*) y por las descargas directas de documento.
* **`Wayback_URL`** (`https://web.archive.org/web/<timestamp>/<original>`): apunta a la página contenedora estándar de Internet Archive con metadatos interactivos de la captura, útil para inspección archivística y consulta de capturas vecinas.

## Integridad y Esquema Original

El campo está poblado exactamente en los **2,232 registros** con `Wayback_Available = true` (100 % únicos, sin duplicados) y permanece vacío en los 11,726 registros pendientes. Cada URL conserva el esquema interno exacto registrado en el índice CDX de Internet Archive (**1,979** capturas con `<original>` en `http://` y **253** en `https://`), conforme a la [Regla de Selección de Capturas y Complementación Wayback CDX](../rules/seleccion_captura_wayback.md).[^regla-wayback]

[^contrato-hemeroteca]: Contrato físico del dataset (`datapackage.yaml`).
[^regla-wayback]: Regla metodológica de construcción de URLs Wayback y preservación del esquema original.
[^script-wayback]: Función `build_wayback_urls` en `scripts/find_wayback_pdfs.py`.
