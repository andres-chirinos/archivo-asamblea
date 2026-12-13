# Cómputos Atestiguados

Consultas SQL reproducibles en DuckDB que implementan las reglas metodológicas del catálogo [Hemeroteca Histórica de Bolivia](../datasets/hemeroteca_completa.md) para producir métricas de cobertura y series temporales históricas.

* [Resumen de Cobertura en Wayback Machine por Periódico](resumen_cobertura_wayback.md) - Calcula totales de ejemplares, disponibles, pendientes, porcentaje de cobertura y desglose por origen (`hemeroteca` vs `wayback`) para cada cabecera.
* [Serie Temporal Histórica de Preservación (1873–1942)](serie_temporal_preservacion.md) - Construye la serie anual de 41 años extrayendo el año calendario canónico desde `Fecha` con respaldo en `Anio` de cuatro dígitos.
