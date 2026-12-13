# Registro de Curación (`log.md`)

## 2026-12-13
- **Alineación ODKN v0.4 (`antigravity/odkn-swarm`):** Reestructuración del directorio `data/` como bundle ODKN v0.4 / OKF v0.3 con contratos tabulares Frictionless en Plano 0 (`datasets/datapackage.yaml`, `datasets/hemeroteca_completa.schema.json`, `classifications/datapackage.yaml`, `classifications/periodicos_bolivia.{csv,schema.json}`, `classifications/origen_registro.{csv,schema.json}`), conceptos documentados en Plano 1 (`Dataset`, `Classification`, `Variable`, `Rule`, `Attested Computation`) y descriptores de acceso y gobernanza en Plano 2 (`.odkn/access/` y `.odkn/policy/`).

## 2026-11-29
- **Publicación del catálogo web estático (`abce6b5`, `26371a3`, `b41180c`):** Implementación del visor Astro SSG, el módulo de análisis `src/lib/hemeroteca.js`, el flujo de despliegue en GitHub Pages y las pruebas automatizadas sobre el catálogo completo.
- **Enriquecimiento y complementación con Wayback Machine (`34c6d79`):** Ejecución de `scripts/find_wayback_pdfs.py` contra el API CDX de Internet Archive (`hemeroteca.vicepresidencia.gob.bo/`, HTTP 200, PDF), incorporando 6 columnas de trazabilidad (`Wayback_Available`, `Wayback_Timestamp`, `Wayback_URL`, `Wayback_PDF_URL`, `Wayback_MimeType`, `Origen`), verificando 2 232 capturas preservadas y recuperando 772 ejemplares adicionales (`Origen=wayback`) para alcanzar 13 958 registros totales.
- **Extracción inicial de la Hemeroteca (`ab89597`):** Captura inicial de 13 186 registros bibliográficos (9 columnas) desde `https://hemeroteca.vicepresidencia.gob.bo/` mediante `scripts/extract.js`.
