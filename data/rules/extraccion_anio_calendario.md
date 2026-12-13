---
type: Rule
title: "Regla de Extracción Canónica del Año Calendario"
description: "Formaliza el algoritmo determinístico de extracción del año calendario desde Fecha con respaldo en Anio de cuatro dígitos, evitando la sobrecarga de ordinales de volumen."
tags:
  - rule
  - hemeroteca
  - temporal
  - "TLP:CLEAR"
sources:
  - id: dataset-hemeroteca
    resource: "/datasets/hemeroteca_completa.md"
    title: "Hemeroteca Histórica de Bolivia (1873–1942)"
  - id: var-anio
    resource: "/variables/anio.md"
    title: "Año de Publicación u Ordinal de Volumen (`Anio`)"
  - id: var-fecha
    resource: "/variables/fecha.md"
    title: "Fecha de Publicación (`Fecha`)"
  - id: lib-hemeroteca
    resource: "https://github.com/andres-chirinos/archivo-asamblea/blob/main/src/lib/hemeroteca.js"
    title: "Biblioteca compartida de normalización y series temporales (`src/lib/hemeroteca.js`)"
generated:
  by: "antigravity/odkn-swarm"
  at: "2026-12-13T04:35:00Z"
---

# Regla de Extracción Canónica del Año Calendario

Esta regla establece el procedimiento obligatorio para obtener el año calendario gregoriano de cada ejemplar en [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md), evitando los errores de clasificación provocados por la sobrecarga semántica de la columna [Año de Publicación u Ordinal de Volumen](../variables/anio.md).[^dataset-hemeroteca][^var-anio]

## Motivación

En `hemeroteca_completa.csv`, **6,237 filas** almacenan en `Anio` el ordinal editorial del periódico (`1`–`13`, por ejemplo «Año III»), mientras que **7,721 filas** almacenan un año calendario de cuatro dígitos (`1905`–`1942`).[^var-anio] Por otra parte, [Fecha de Publicación](../variables/fecha.md) está poblada con un año explícito de cuatro dígitos al final de la cadena en **13,955 filas** y vacía únicamente en 3 filas de *La Calle* (1938) cuyo `Anio` es `1938`.[^var-fecha]

## Algoritmo Canónico

En conformidad con `extractCalendarYear` en `src/lib/hemeroteca.js`, el año calendario de una fila se resuelve mediante la siguiente precedencia estricta:[^lib-hemeroteca]

1. **Prioridad 1 — `Fecha`:** extraer el año de cuatro dígitos al final de la cadena `Fecha` (expresión `([0-9]{4})$` o `\b(18\d{2}|19\d{2}|20\d{2})\b` sobre el formato `<día_semana> <día> de <Mes>, <YYYY>`).
2. **Prioridad 2 — Carpeta de `PDF_URL` (implementación JS):** si `Fecha` no contiene un año válido, buscar un segmento de directorio de cuatro dígitos `/18xx/`, `/19xx/` o `/20xx/` dentro de `PDF_URL`.
3. **Prioridad 3 — `Anio` de cuatro dígitos:** si las etapas anteriores no devuelven resultado, aceptar `Anio` **únicamente** cuando coincide exactamente con cuatro dígitos (`^[0-9]{4}$`, restringido a siglos históricos `18xx`–`20xx`). Los valores de uno o dos dígitos (`1`–`13`) se descartan siempre como ordinales de volumen.
4. **Sin coincidencia:** devolver `NULL` (nunca imputar con el ordinal de volumen ni con el año de captura de Wayback Machine).

## Equivalencia y Garantía sobre el Acervo Actual

Sobre las 13,958 filas del acervo actual (incluidos los 3 registros sin `Fecha` de *La Calle* 1938), aplicar directamente la regla SQL de dos pasos —extraer `([0-9]{4})$` desde `Fecha` con respaldo en `Anio` cuando cumple `^[0-9]{4}$`— produce exactamente los mismos **41 años calendario** (`1873`–`1942`) y **0 registros sin año** que `extractCalendarYear` en `src/lib/hemeroteca.js`.[^lib-hemeroteca] Esta implementación determinística se materializa en el cómputo sancionado [Serie Temporal Histórica de Preservación](../computations/serie_temporal_preservacion.md).

[^dataset-hemeroteca]: Dataset maestro `hemeroteca_completa.csv`.
[^var-anio]: Variable `Anio` y documentación de su sobrecarga entre ordinales de volumen y años calendario.
[^var-fecha]: Variable `Fecha` y documentación de los 3 registros vacíos de *La Calle* 1938.
[^lib-hemeroteca]: Función `extractCalendarYear` en `src/lib/hemeroteca.js`.
