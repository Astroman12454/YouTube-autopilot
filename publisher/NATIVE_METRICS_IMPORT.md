# ORYNAX · Métricas nativas y calidad de sincronización

**Ejecución existente:** `.github/workflows/orynax-deep-analytics.yml` consulta Buffer, conserva sus snapshots y combina opcionalmente exportaciones nativas **ya autorizadas**. No añade cuentas, servicios de pago ni publica vídeos.

## Cómo aportar datos nativos sin inventarlos

La rama privada `analytics` puede contener archivos JSON en `analytics_data/native_exports/`. El workflow los descarga a su carpeta temporal y el validador `publisher/native_metrics.py` rechaza entradas sin identidad y fecha de muestreo. Una exportación manual requiere verificar que realmente procede de la plataforma indicada; la presencia del archivo por sí sola no demuestra autenticidad.

Ejemplo **de estructura, sin métricas reales** (no ejecutar como fuente de resultados):

```json
{
  "snapshots": [
    {
      "episode_id": "example-case-video",
      "platform": "youtube",
      "post_id": "buffer-post-id-from-ledger",
      "native_post_id": "actual-youtube-video-id",
      "sent_at": "2026-11-22T17:00:00Z",
      "metrics_updated_at": "2026-11-23T17:00:00Z",
      "source": "youtube_studio_export",
      "metrics": {
        "views": 100,
        "averageTimeWatched": 12.1
      }
    }
  ]
}
```

Los números y los IDs anteriores son **ficticios**: no deben incorporarse al análisis de ORYNAX. Nunca importar archivos de ejemplo como observaciones.

Fuentes reconocidas: `youtube_studio_export`, `youtube_analytics_api`, `tiktok_native_export`, `tiktok_analytics_api`, `instagram_insights_export`, `instagram_graph_api`.

Las métricas no presentes no se rellenan con ceros. Una vista igual a cero solo es válida si la fuente y su fecha están confirmadas. Se conserva por indicador `metric_sources`, `metric_updated_at`, `metric_status`; los registros `native_post_id` y `post_id` deben referirse a la misma publicación del mismo MP4. Un conflicto de ID nativo genera `identity_conflict=true`.

Las comparaciones siguen los hitos 1 h / 6 h / 24 h / 72 h / 7 días desde `sent_at` usando **la marca temporal de la propia métrica**. Las publicaciones con distinta edad de muestreo no forman cohortes comparables. Sin retención nativa no se infiere el segundo exacto de abandono.

## Limitaciones reales

- El repositorio dispone actualmente de un colector Buffer de solo lectura y un importador de exportaciones nativas autorizadas, **no** de credenciales OAuth nativas demostradas para las tres plataformas.
- Para mejorar la cobertura histórica, completar el ledger de publicaciones (el último informe revisado contenía 18 publicaciones trazadas, no todas las entradas del agregado Buffer suministrado).
- El experimento de 16 originales solo podrá analizar retención comparable cuando sus publicaciones estén verificadas, autorizadas y se obtengan métricas a la misma antigüedad.
- Los informes `publisher/learning_advisor.py` son observacionales; no cambian automáticamente los guiones ni demuestran causalidad.
