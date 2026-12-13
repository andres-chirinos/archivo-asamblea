# Variables

Definiciones semánticas *Contract-First* de las variables clave de la colección [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md), enlazadas determinísticamente al contrato físico en `datapackage.yaml`.

* [Periódico (`Periodico`)](periodico.md) - Cabecera histórica boliviana a la que pertenece el ejemplar, vinculada al clasificador de periódicos.
* [Año de Publicación u Ordinal de Volumen (`Anio`)](anio.md) - Campo semánticamente sobrecargado que alterna ordinales de volumen (`1`–`13`) y años calendario de cuatro dígitos (`1905`–`1942`).
* [Fecha de Publicación (`Fecha`)](fecha.md) - Cadena textual en español con la fecha histórica de publicación (1873–1942) y documentación de los registros sin fecha inferible.
* [Número de Ejemplar (`Numero`)](numero.md) - Numeración secuencial del ejemplar en la cabecera, vacíos en registros complementados desde Wayback y anomalías de catálogo fuente.
* [Origen del Registro (`Origen`)](origen.md) - Procedencia de incorporación de cada fila al catálogo unificado (`hemeroteca` o `wayback`).
* [Disponibilidad en Wayback Machine (`Wayback_Available`)](wayback_available.md) - Indicador booleano de preservación verificada del PDF en Internet Archive Wayback Machine.
* [URL Original del PDF (`PDF_URL`)](pdf_url.md) - Dirección canónica del documento PDF en la Hemeroteca de la Vicepresidencia y tratamiento de URLs duplicadas en fuente.
* [URL Directa de PDF en Wayback (`Wayback_PDF_URL`)](wayback_pdf_url.md) - Dirección directa (`id_`) al flujo binario del PDF archivado en Wayback Machine frente a la página contenedora `Wayback_URL`.

## Schema Index

| Resource | Column | Type | Local Variable | Relation |
| :--- | :--- | :--- | :--- | :--- |
| `hemeroteca_completa` | `Anio` | `integer` | [anio.md](anio.md) | — |
| `hemeroteca_completa` | `Editor` | `string` | — | — |
| `hemeroteca_completa` | `Fecha` | `string` | [fecha.md](fecha.md) | — |
| `hemeroteca_completa` | `Numero` | `integer` | [numero.md](numero.md) | — |
| `hemeroteca_completa` | `Origen` | `string` | [origen.md](origen.md) | `dct:conformsTo` -> `/classifications/origen_registro.md` |
| `hemeroteca_completa` | `PDF_URL` | `string (uri)` | [pdf_url.md](pdf_url.md) | — |
| `hemeroteca_completa` | `Paginas` | `integer` | — | — |
| `hemeroteca_completa` | `Periodico` | `string` | [periodico.md](periodico.md) | `dct:conformsTo` -> `/classifications/periodicos_bolivia.md` |
| `hemeroteca_completa` | `Subtitulo` | `string` | — | — |
| `hemeroteca_completa` | `Thumbnail_URL` | `string (uri)` | — | — |
| `hemeroteca_completa` | `Wayback_Available` | `boolean` | [wayback_available.md](wayback_available.md) | — |
| `hemeroteca_completa` | `Wayback_MimeType` | `string` | — | — |
| `hemeroteca_completa` | `Wayback_PDF_URL` | `string (uri)` | [wayback_pdf_url.md](wayback_pdf_url.md) | — |
| `hemeroteca_completa` | `Wayback_Timestamp` | `string` | — | — |
| `hemeroteca_completa` | `Wayback_URL` | `string (uri)` | — | — |
| `origen_registro` | `code` | `string` | — | — |
| `origen_registro` | `label` | `string` | — | — |
| `origen_registro` | `notes` | `string` | — | — |
| `origen_registro` | `parent_code` | `string` | — | — |
| `origen_registro` | `valid_from` | `date` | — | — |
| `origen_registro` | `valid_to` | `date` | — | — |
| `periodicos_bolivia` | `code` | `string` | — | — |
| `periodicos_bolivia` | `label` | `string` | — | — |
| `periodicos_bolivia` | `notes` | `string` | — | — |
| `periodicos_bolivia` | `parent_code` | `string` | — | — |
| `periodicos_bolivia` | `valid_from` | `integer` | — | — |
| `periodicos_bolivia` | `valid_to` | `integer` | — | — |
