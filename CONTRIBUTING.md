# Guía de Contribución

Gracias por contribuir a **Avisario Hemerográfico · Archivo Asamblea**. Este repositorio sigue las convenciones de ingeniería de `andres-chirinos/odkn` para mantener la integridad criptográfica del paquete de datos ODKN v0.4 y la estabilidad de la aplicación web Astro.

## Flujo de trabajo (Trunk-Based Development)

- La rama principal es `main` y debe mantenerse siempre desplegable y en verde.
- Trabaja en ramas cortas enfocadas en un único cambio (por ejemplo: `feat/odkn-format`, `fix/wayback-parser`, `docs/variables-catalog`).
- Abre Pull Requests pequeños y revisables contra `main`. Toda contribución debe pasar las verificaciones automáticas definidas en `.github/workflows/ci.yml`.
- Respeta los finales de línea **LF** definidos en `.gitattributes`: los digests `sha256` del bundle ODKN se calculan sobre bytes exactos.

## Conventional Commits

Usa mensajes de commit en formato **Conventional Commits** (`<tipo>(<alcance>): <resumen imperativo>`):

- `feat(scope): ...` — nueva funcionalidad, concepto ODKN o mejora visible.
- `fix(scope): ...` — corrección de errores en scripts, app web o metadatos.
- `docs(scope): ...` — cambios en documentación (`README.md`, `CONTRIBUTING.md`, fichas narrativas).
- `test(scope): ...` — incorporación o ajuste de pruebas unitarias/integración.
- `ci(scope): ...` — cambios en workflows de GitHub Actions.
- `chore(scope): ...` — mantenimiento, dependencias o configuración de herramientas.

Alcances recomendados: `data`, `odkn`, `web`, `scripts`, `ci`, `docs`, `tests`.

Ejemplos:

```text
feat(odkn): estructurar catálogo hemerográfico como bundle ODKN v0.4
fix(scripts): corregir normalización de URLs con puerto explícito en CDX
docs(readme): documentar comandos CLI de validación y perfilado ODKN
```

## Reglas al modificar el bundle ODKN (`data/`)

1. **Contract-First DRY**: los nombres físicos de columnas, tipos primitivos y restricciones deben declararse únicamente en los archivos Frictionless (`datapackage.yaml`, `*.schema.json`). En Markdown (`data/variables/*.md`, `data/datasets/*.md`) documenta solo semántica, definiciones y enlaces al contrato.
2. **Integridad de digests y bitácora**: si modificas cualquier CSV, esquema o política ODRL en `data/`, recalcula su `sha256` en el frontmatter/sidecar correspondiente y registra el cambio en `data/log.md` (con encabezado `## YYYY-MM-DD`, orden cronológico inverso).
3. **Índice de variables y perfiles**: actualiza `data/variables/index.md` ejecutando `odkn schema-index data` y actualiza `data/.odkn/drift/` ejecutando `odkn profile data` (no edites los perfiles de drift a mano).
4. **Atestación humana (`verified[]`)**: nunca incluyas `verified[]` en contenido generado automáticamente sin revisión humana explícita.

## Compuertas de verificación obligatorias antes de abrir un PR

Antes de subir tus cambios o solicitar revisión, ejecuta y verifica que todas las compuertas pasen sin errores:

```bash
# 1. Pruebas y compilación de la aplicación Astro
npm test
npm run build

# 2. Calidad y pruebas de Python
ruff check scripts/ tests/
pytest -q

# 3. Conformidad estricta del bundle ODKN v0.4
odkn validate data --strict --check-crosswalk --json
odkn schema-index data --check
```

Opcionalmente, verifica el empaquetado determinista antes de publicar cambios grandes en `data/`:

```bash
odkn pack data -o /tmp/archivo-asamblea-odkn.tar.gz
```
