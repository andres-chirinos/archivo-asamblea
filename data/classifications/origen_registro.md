---
type: Classification
title: "Origen del Registro Catalográfico"
description: "Lista controlada de los códigos de procedencia que identifican si un registro fue extraído del catálogo web de la Hemeroteca o recuperado desde Wayback Machine."
resource: "/classifications/origen_registro.csv"
tags:
  - clasificador
  - procedencia
  - linaje
  - "TLP:CLEAR"
sources:
  - id: dp-clasificaciones
    resource: "/classifications/datapackage.yaml"
    title: "Data Package de Clasificaciones Controladas de Archivo Asamblea"
  - id: regla-wayback
    resource: "/rules/seleccion_captura_wayback.md"
    title: "Selección y Complementación de Capturas en Wayback Machine"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
x-odkn:
  metadata:
    - path: /classifications/datapackage.yaml
      sha256: 7d480afb8a204faad9e9759dd380bfe4ed0617930f8cfc649b01095e148ef51e
      standard: datapackage/2.0
  contracts:
    - path: /classifications/origen_registro.schema.json
      sha256: 2b406737deab45b3fff62dba8a5bea308e861e146faa2daccc47c5e3c5fa7988
      standard: tableschema/2.0
  distributions:
    - path: /classifications/origen_registro.csv
      sha256: 81198a952c53d0bccb51d86ad62606e569e2238ab309760f70e64a1407004366
      media_type: text/csv
      format: csv
      byte_size: 340
---

# Origen del Registro Catalográfico

Lista controlada de procedencia que gobierna el dominio de valores de la variable [Origen](../variables/origen.md) en el [Catálogo Completo de la Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md).[^dp-clasificaciones]

Los códigos vigentes (`hemeroteca` y `wayback`) y sus descripciones residen exclusivamente en `origen_registro.csv` y su contrato `origen_registro.schema.json`. La asignación de registros recuperados exclusivamente desde capturas archivadas sigue la regla [Selección y Complementación de Capturas en Wayback Machine](../rules/seleccion_captura_wayback.md).[^regla-wayback]

[^dp-clasificaciones]: Data Package (`datapackage.yaml`) y Table Schema (`origen_registro.schema.json`) de las clasificaciones controladas.
[^regla-wayback]: Regla metodológica que define el proceso de complementación con registros `wayback`.
