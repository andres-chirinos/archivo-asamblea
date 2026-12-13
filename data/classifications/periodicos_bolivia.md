---
type: Classification
title: "Catálogo de Periódicos Históricos de Bolivia"
description: "Lista controlada de los 19 periódicos históricos bolivianos del catálogo (1873–1942), con su identificador slug, nombre canónico y cobertura de años calendario."
resource: "/classifications/periodicos_bolivia.csv"
tags:
  - clasificador
  - periodicos
  - prensa-historica
  - bolivia
  - "TLP:CLEAR"
sources:
  - id: dp-clasificaciones
    resource: "/classifications/datapackage.yaml"
    title: "Data Package de Clasificaciones Controladas de Archivo Asamblea"
  - id: ds-hemeroteca
    resource: "/datasets/hemeroteca_completa.md"
    title: "Catálogo Completo de la Hemeroteca Histórica de Bolivia (1873–1942)"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
x-odkn:
  metadata:
    - path: /classifications/datapackage.yaml
      sha256: 7d480afb8a204faad9e9759dd380bfe4ed0617930f8cfc649b01095e148ef51e
      standard: datapackage/2.0
  contracts:
    - path: /classifications/periodicos_bolivia.schema.json
      sha256: ad33e4aa512ec5a7711a8df15374e3f6972d8b2ec5230d0942a78a0b9dca6515
      standard: tableschema/2.0
  distributions:
    - path: /classifications/periodicos_bolivia.csv
      sha256: 9a676f42f60adee70a487ad79a7af8865a17c97d8f7e952de0f37d6999cec196
      media_type: text/csv
      format: csv
      byte_size: 1977
  relations:
    - predicate: dct:spatial
      ref: https://www.wikidata.org/wiki/Q750
---

# Catálogo de Periódicos Históricos de Bolivia

Lista controlada de un solo nivel que enumera las **19 cabeceras de prensa histórica boliviana** catalogadas entre 1873 y 1942 en el [Catálogo Completo de la Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md).[^ds-hemeroteca]

La tabla normativa y su contrato tabular residen exclusivamente en `periodicos_bolivia.csv` y `periodicos_bolivia.schema.json`, sin duplicar el listado completo en Markdown.[^dp-clasificaciones] Cada fila asocia el identificador `code` (correspondiente al segmento `/webassets/docs/<slug>/` en las URLs de origen) con el nombre canónico `label` usado en la variable [Periódico](../variables/periodico.md), junto con los años calendario mínimo (`valid_from`) y máximo (`valid_to`) observados en el catálogo y un resumen cuantitativo de preservación en `notes`.

[^dp-clasificaciones]: Data Package (`datapackage.yaml`) y Table Schema (`periodicos_bolivia.schema.json`) de las clasificaciones controladas.
[^ds-hemeroteca]: Dataset principal del cual se derivan las 19 cabeceras y sus intervalos de cobertura.
