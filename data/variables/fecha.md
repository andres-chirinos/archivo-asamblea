---
type: Variable
title: "Fecha de Publicación (`Fecha`)"
description: "Definición semántica Contract-First de la cadena de fecha en español (1873–1942) y tratamiento de los 3 registros vacíos de La Calle 1938."
resource: "/datasets/datapackage.yaml#hemeroteca_completa/Fecha"
tags:
  - variable
  - hemeroteca
  - temporal
  - "TLP:CLEAR"
sources:
  - id: contrato-hemeroteca
    resource: "/datasets/datapackage.yaml"
    title: "Data Package de la Hemeroteca Histórica de Bolivia"
  - id: regla-anomalias
    resource: "/rules/calidad_y_anomalias_fuente.md"
    title: "Política de Calidad y Anomalías de Fuente"
  - id: regla-anio-calendario
    resource: "/rules/extraccion_anio_calendario.md"
    title: "Regla de Extracción Canónica del Año Calendario"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
---

# Fecha de Publicación (`Fecha`)

Expresa la fecha histórica de publicación del ejemplar en formato textual en español (`<día_semana> <día> de <Mes>, <YYYY>`, por ejemplo `viernes 24 de Enero, 1873`) dentro de [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md).[^contrato-hemeroteca]

El tipo físico textual y el patrón de expresión regular residen exclusivamente en el contrato `hemeroteca_completa.schema.json`. Al no emplear sintaxis RFC 3339 / ISO 8601, el campo se modela físicamente como cadena de texto y la cobertura temporal formal (`1873-01-24` a `1942-06-30`) se declara en el metadato `x-odkn.coverage.temporal` del dataset.

## Cobertura y Consistencia Calendaria

* **13,955 registros poblados** (7,099 fechas distintas), todos analizables como fechas válidas del calendario gregoriano entre el **24 de enero de 1873** (*La Reforma*) y el **30 de junio de 1942** (*La Calle*).
* Constituye la fuente primaria para derivar el año calendario canónico de cada fila según la [Regla de Extracción Canónica del Año Calendario](../rules/extraccion_anio_calendario.md).[^regla-anio-calendario]

## Valores Vacíos y Anomalías de Origen

Existen exactamente **3 registros con `Fecha` vacía** (todos pertenecientes a *La Calle*, año `1938`, con `Origen = wayback`). Esta ausencia no se debe a una pérdida en el pipeline local, sino a errores tipográficos presentes en los nombres de archivo originales archivados en Wayback Machine (`10 de septiembree de 1938.pdf`, `25 de noviembrede 1938.pdf` y `9 de septiembe de 1938.pdf`), que impiden el parseo determinístico sin inventar fechas.[^regla-anomalias]

Conforme a la [Política de Calidad y Anomalías de Fuente](../rules/calidad_y_anomalias_fuente.md), estos 3 campos se conservan vacíos de forma no destructiva; su año calendario (`1938`) se recupera sin ambigüedad a través del respaldo definido en la [Regla de Extracción Canónica del Año Calendario](../rules/extraccion_anio_calendario.md).[^regla-anomalias][^regla-anio-calendario]

[^contrato-hemeroteca]: Contrato físico del dataset (`datapackage.yaml`).
[^regla-anomalias]: Política de preservación no destructiva de anomalías en nombres de archivo fuente.
[^regla-anio-calendario]: Regla metodológica de respaldo sobre `Anio` / `PDF_URL` cuando `Fecha` está vacía.
