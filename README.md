# Avisario Hemerográfico · Archivo Asamblea

Índice hemerográfico abierto y visor web estático para la prensa histórica boliviana (1873–1942), construido a partir del catálogo de `hemeroteca.vicepresidencia.gob.bo` (Biblioteca y Archivo Histórico de la Asamblea Legislativa Plurinacional) y enriquecido con capturas PDF preservadas en Internet Archive (Wayback Machine).

El repositorio combina dos componentes coordinados:

1. **Paquete de conocimiento de datos ODKN v0.4 (`data/`)**: catálogo tabular, contratos Frictionless, grafo semántico OKF v0.3, sidecars de acceso/gobernanza/perfilado y soporte de validación, empaquetado determinista y consumo vía MCP.
2. **Aplicación web estática Avisario (`src/`)**: interfaz construida con Astro 5 y desplegada en GitHub Pages para explorar, filtrar, contrastar en doble visor y exportar ejemplares disponibles y pendientes.

## Resumen del catálogo

- **Cobertura temporal**: 1873–1942 (41 años calendario distintos).
- **Periódicos indexados**: 19 títulos históricos de Bolivia.
- **Ejemplares registrados**: 13.958 filas (`2.232` disponibles en Wayback Machine y `11.726` pendientes de preservación).
- **Origen de registros**: `13.186` provenientes del catálogo original (`hemeroteca`) y `772` complementados directamente desde capturas PDF de Internet Archive (`wayback`).

## Estructura del paquete ODKN v0.4 (`data/`)

El directorio `data/` es un bundle autocontenido compatible con **ODKN v0.4** (Open Data Knowledge Network) sobre **OKF v0.3** (Open Knowledge Format), organizado en **4 planos** bajo el principio *Contract-First DRY* (los nombres físicos de columnas, tipos y restricciones viven únicamente en los contratos de máquina, sin duplicarse como tablas crudas en Markdown):

### Plano 0 — Contratos Frictionless y activos tabulares

- `data/datasets/hemeroteca_completa.csv`: catálogo principal (UTF-8 con BOM, finales de línea LF, 15 columnas).
- `data/datasets/datapackage.yaml` y `data/datasets/hemeroteca_completa.schema.json`: descriptor Frictionless Data Package y Table Schema de las 15 columnas.
- `data/classifications/`: listas controladas en CSV con sus respectivos `datapackage.yaml` y `*.schema.json`.

### Plano 1 — Grafo semántico OKF v0.3

- `data/index.md`: portada del bundle con frontmatter `okf_version: "0.3"` y bloque `x-odkn:` (`base_uri`, `tlp_ceiling`, `prefixes`, `type_map`).
- `data/log.md`: bitácora cronológica de curación (sin frontmatter, encabezados `## YYYY-MM-DD`).
- `data/datasets/`: fichas de `Dataset` con cobertura temporal, contratos, distribuciones con digests SHA-256, linaje `prov:*` y relaciones semánticas.
- `data/classifications/`: conceptos `Classification` respaldados por tablas controladas.
- `data/variables/`: conceptos `Variable` enlazados de forma determinista al contrato del Plano 0 (`resource: "/datasets/datapackage.yaml#..."`) e índice generado en `data/variables/index.md` (`## Schema Index`).
- `data/computations/`: definiciones `Attested Computation` para consultas reproducibles sobre el catálogo.
- `data/rules/`: reglas metodológicas y criterios normativos (`Rule`).

### Plano 2 — Sidecars desacoplados (`data/.odkn/`)

- `data/.odkn/access/`: descriptores de acceso (`*.access.json`) para motores tabulares locales.
- `data/.odkn/policy/`: pistas de gobernanza no autoritativas (`*.policy.json`, `authoritative: false`) y políticas ODRL 2.2 (`*.odrl.jsonld`).
- `data/.odkn/drift/`: perfiles observados generados offline mediante `odkn profile` (nunca se editan manualmente ni mutan los `.md`).

### Plano 3 — Validación, empaquetado determinista y MCP

Requisitos de Python 3.11+ y herramientas de desarrollo:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install pytest ruff odkn==0.5.0
```

Comandos principales del CLI `odkn`:

```bash
# Validar conformidad ODKN v0.4 estricta, digests SHA-256, CURIEs y enlaces Variable/Crosswalk
odkn validate data --strict --check-crosswalk --json

# Verificar que el índice de variables (data/variables/index.md) esté sincronizado con los contratos
odkn schema-index data --check

# Regenerar perfiles observados offline en data/.odkn/drift/
odkn profile data

# Empaquetar el bundle determinista en un archivo tar.gz
odkn pack data -o archivo-asamblea-odkn.tar.gz

# Exponer el bundle como servidor MCP de solo lectura (JSON-RPC 2.0)
odkn mcp serve --bundle data
```

## Aplicación web Avisario (Astro)

Requiere Node.js 22+. La aplicación lee `data/datasets/hemeroteca_completa.csv` en tiempo de compilación para generar la portada estática y el catálogo compacto `/catalog.json`.

```bash
# Instalar dependencias exactas desde package-lock.json
npm ci

# Servidor de desarrollo local
npm run dev

# Ejecutar pruebas unitarias y de integración (Node test runner)
npm test

# Compilar el sitio estático en dist/
npm run build
```

## Pipeline de datos

1. **Extracción desde la hemeroteca (`scripts/extract.js`)**: script autoejecutable (IIFE) pensado para ejecutarse en la consola del navegador sobre el listado de `https://hemeroteca.vicepresidencia.gob.bo`. Recorre la paginación con una pausa de cortesía de 1,5 segundos y descarga `hemeroteca_completa.csv` (9 columnas base, UTF-8 con BOM).
2. **Enriquecimiento y complementación con Wayback Machine (`scripts/find_wayback_pdfs.py`)**: CLI en Python 3.11+ (solo biblioteca estándar) que consulta la API CDX de Internet Archive, selecciona la mejor captura PDF HTTP 200 por ejemplar, añade las 6 columnas `Wayback_*` y `Origen`, e incorpora PDFs archivados que no figuraban en el catálogo original infiriendo sus metadatos desde la URL.

```bash
# Simulación sin modificar el archivo
python3 scripts/find_wayback_pdfs.py --dry-run

# Actualizar data/datasets/hemeroteca_completa.csv in-place (guardando caché CDX)
python3 scripts/find_wayback_pdfs.py --save-cdx /tmp/cdx.json

# Ejecutar en modo offline desde un volcado CDX guardado (sin agregar filas nuevas)
python3 scripts/find_wayback_pdfs.py --load-cdx /tmp/cdx.json --no-complement
```

Pruebas y linter de Python:

```bash
ruff check scripts/ tests/
pytest -q
```

## Estructura del repositorio

```text
.
├── .gitattributes                # Enfuerza finales de línea LF (determinismo SHA-256)
├── .github/workflows/
│   ├── ci.yml                    # Validación web, Python y bundle ODKN en PRs y main
│   └── deploy.yml                # Despliegue automático de Astro en GitHub Pages
├── CONTRIBUTING.md               # Flujo trunk-based, Conventional Commits y compuertas
├── pyproject.toml                # Configuración Python 3.11+, pytest y ruff
├── package.json                  # Dependencias y scripts de Astro
├── data/                         # Bundle de conocimiento ODKN v0.4
│   ├── index.md
│   ├── log.md
│   ├── datasets/                 # hemeroteca_completa.csv + datapackage/schema + Dataset .md
│   ├── classifications/          # Listas controladas + contratos + Classification .md
│   ├── variables/                # Semántica de columnas + Schema Index
│   ├── computations/             # Consultas reproducibles (Attested Computation)
│   ├── rules/                    # Reglas metodológicas
│   └── .odkn/                    # Sidecars desacoplados (access, policy, drift)
├── scripts/
│   ├── extract.js                # Extractor de consola para hemeroteca.vicepresidencia.gob.bo
│   └── find_wayback_pdfs.py      # Enriquecimiento y complementación con Wayback CDX API
├── src/                          # Aplicación Astro (Avisario Hemerográfico)
└── tests/                        # Pruebas JS (node:test) y Python (pytest)
```

## Licencia

Los metadatos del catálogo, los contratos tabulares y el grafo de conocimiento ODKN contenidos en `data/` se distribuyen bajo licencia **CC-BY-4.0** (Creative Commons Attribution 4.0 International). Los documentos PDF originales referenciados por URL pertenecen a sus respectivos acervos históricos (Biblioteca y Archivo Histórico de la Asamblea Legislativa Plurinacional / Vicepresidencia del Estado Plurinacional de Bolivia) y las capturas enlazadas corresponden a Internet Archive (Wayback Machine).
