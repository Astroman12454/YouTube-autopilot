# ORYNAX — Métricas reales por vídeo y red social

## Objetivo y cadencia
- **4 vídeos originales/día × 3 plataformas = 12 publicaciones/día** (objetivo de producción; no afirmación de que ya se alcance).
- El pipeline `.github/workflows/orynax-deep-analytics.yml` ejecuta **diariamente a las 07:20 UTC** y puede lanzarse manualmente.
- Los episodios de `produccion/<slug>/` se vinculan con `publicacion.json` → `buffer_post_ids` (5-12-2026), además del Issue #1.
- Consume la API de Buffer **solo en lectura**, identifica los posts reales a través de `ORYNAX-PUBLISH-CLAIM:<episode>:<platform>:<sha> / BUFFER_POST_ID:<id>` en el Issue #1 y conserva los datos históricos en la rama privada `analytics`.
- Resultados disponibles en `analytics_data/latest/dashboard.html`, `analytics.json`, `orynax_posts.csv` y `orynax_cohorts.csv`. CSV UTF-8 con BOM para abrir directamente desde iPhone/iPad/Excel.

## Métricas calculadas por publicación
- Episodio, plataforma, Buffer Post ID, estado de publicación, fecha, enlace público, antigüedad de la publicación, fecha de actualización de métricas.
- Vistas, likes/reacciones, comentarios, compartidos, guardados, alcance e impresiones **solo cuando la API las devuelve**.
- Ratio de likes = likes/vistas × 100; ratio de comentarios = comentarios/vistas × 100; interacción básica = (likes + comentarios)/vistas × 100. Se omite cuando faltan métricas o vistas = 0.
- Crecimiento de vistas desde la primera instantánea almacenada. Las medidas no disponibles son `null`, nunca cifras inventadas.
- Vídeos con escasa distribución: solo si han pasado 24 horas y la red tiene **≥5 vídeos medidos**, indicar si las vistas son inferiores al **25 % de la mediana** de esa red. Se trata de una alerta descriptiva, no de un algoritmo de recomendación ni una garantía de viralidad.

## Análisis por categoría
Categorías iniciales (pueden ampliarse): `unsolved_mystery`, `historical_heist`, `poisoning`, `kidnapping`, `serial_crime`, `court_case`, `forensic_breakthrough`, `other`. La clasificación actual usa reglas y palabras clave. Para evitar errores, cada ficha `publisher/editorials/<episode>.json` puede incorporar `topic_tags` con una lista de categorías revisadas por el director.

Por plataforma y categoría: recuento de vídeos, mediana de vistas, mediana de % likes y mediana de % comentarios. Hasta contar con **5 vídeos por grupo**, los hallazgos quedan marcados `insufficient`. No interpretar las diferencias como efectos causales.

## Análisis de hashtags
Se extraen las etiquetas **realmente usadas** en el texto publicado en cada red, no de un plan previo de copy. Por red y hashtag: número de vídeos, mediana de vistas, medianas de interacción; mínimo 5 casos para evidencia observacional preliminar. Para medir de forma causal el efecto de un hashtag, se necesitan pruebas A/B controladas; no basta con correlaciones.

## Evolución del canal
El informe incluye el volumen de publicaciones por fecha y las vistas observadas por cohorte de vídeos publicados ese día. También conserva las instantáneas acumulativas diarias para futuras curvas temporales.
**Advertencia:** vistas de los vídeos no equivale a número de seguidores. Para número total de suscriptores de YouTube, seguidores de Instagram o TikTok y retención exacta se requieren permisos, API nativas u otros informes oficiales que den acceso a esos campos. No se inventan valores; este componente queda pendiente de conexión a los datos oficiales.

## Interpretación y calidad
- Buffer actualiza muchas métricas diariamente, pudiendo reflejar hasta ~24 horas de retraso. Evitar conclusiones sobre vídeos publicados hace unas horas.
- Las vistas y reacciones tienen definiciones diferentes entre YouTube, TikTok e Instagram. Comparar dentro de cada red antes de comparar entre redes.
- Analizar por edad del vídeo (24 h, 72 h, 7 días, 30 días) y por muestra mínima para no favorecer los vídeos antiguos. Los porcentajes pueden ser más útiles que conteos brutos.
- **No se recopilan textos de comentarios**, por lo que `comentarios` mide el número, no el sentimiento ni temas mencionados. El análisis de sentimiento requiere permisos y uso conforme a los términos de cada plataforma.
- No publicar ni alterar publicaciones en nombre de la analítica. La recopilación y el dashboard son solo lectura.

## Fuentes de la API
- https://developers.buffer.com/reference.html
- https://developers.buffer.com/guides/post-metrics
- https://developers.google.com/youtube/data/reference/rest/v3/videos
- https://developers.facebook.com/docs/insights/overview


## Actualización operativa: calidad de datos y aprendizaje (23/11/2026)

Esta sección actualiza y amplía el contrato anterior. El pipeline no depende exclusivamente de Buffer
cuando se dispone de una exportación nativa autorizada:

- \`publisher/analytics_quality.py\` conserva, **por métrica**, el origen, fecha real de actualización y
  estado \`confirmed\`, \`delayed\`, \`pending\` o \`unavailable\`. Un cero antiguo de Buffer
  no se interpreta como cero reproducciones en YouTube Studio.
- \`publisher/native_metrics.py\` admite informes exportados de YouTube Studio/Analytics,
  TikTok o Instagram Insights, pero no supone que ya haya credenciales de esas APIs.
  Los ficheros JSON autorizados se incorporan a \`analytics_data/native_exports/\` de
  la rama privada \`analytics\`. Se valida la pareja episodio + plataforma + ID
  de publicación y se conserva el ID nativo cuando está disponible.
- Se registran ventanas comparables de **1 h, 6 h, 24 h, 72 h y 7 días**. Para evaluar el
  rendimiento de una cohorte se utiliza la fecha de actualización de la métrica, no
  simplemente el momento en que Buffer fue consultado.
- Las publicaciones se vinculan, cuando existen los manifiestos correspondientes,
  a \`engine.commit\`, \`engine.version\`, \`engine.narrative_modules\`,
  \`engine.hook_type\`, \`experiment.arm\`, tipo de escena y duración del MP4.
  Los manifiestos de episodios antiguos que no registraban ese dato muestran \`null\`,
  no una versión deducida del código actual.
- \`publisher/learning_advisor.py\` produce asociaciones exploratorias por plataforma,
  temática, gancho, escenas, evidencia y duración, respetando mínimos de muestra y
  mediciones a edades equivalentes. **No reescribe ni publica vídeos automáticamente.**
- \`publisher/retention_experiment.py\` prepara 16 originales (8 × 25–35 s y 8 ×
  40–50 s) de la biblioteca \`murder_stories_20.json\`; siguen siendo
  candidatos que requieren comprobación documental, autorización editorial y
  métricas suficientes antes de comparar resultados.

**Limitaciones actuales:** la API de Buffer y los reportes privados disponibles no
garantizan curvas por segundo, finalización de vídeo ni seguidores ganados por post
para las tres plataformas. Donde falten permisos o datos exportados, esos campos
permanecen \`null\` y no se infiere el segundo de abandono. El objetivo editorial
de cuatro originales diarios, distribuidos como un único MP4 a tres plataformas,
no autoriza publicaciones nuevas sin pasar las puertas actuales de aprobación.
