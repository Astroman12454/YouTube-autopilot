# Distribución multicanal — investigación 18/11/2026

## Decisión editorial recomendada
**Reutilizar Orinax** como canal de YouTube si no tiene strikes o problemas en YouTube Studio, rebrand a true crime 3D, y abrir perfiles nuevos equivalentes en TikTok e Instagram. El usuario indica ~200 suscriptores y que el canal está «aprobado»; no hemos verificado si eso significa YPP, funciones avanzadas o mera habilitación. No asumir monetización ni estado de cuenta.

Fuentes YouTube sobre cambio de nicho y recomendaciones:
- https://support.google.com/youtube/answer/16541080
- https://support.google.com/youtube/answer/16559651
- https://support.google.com/youtube/answer/16533387

## Arquitectura recomendada
Director editorial (caso documentado, claims, QA) -> video_engine Claude (Remotion/Three.js/React/SVG + TTS + subtítulos + FFmpeg) -> MP4 + publicaciones JSON -> control de calidad -> almacenamiento temporal de acceso URL -> distribuidor -> YouTube Shorts, Instagram Reels, TikTok.

Separar renderizado, preparación de metadatos y publicación: mismos assets audiovisuales básicos, textos distintos por plataforma, subtítulos integrados, portada/primer fotograma adecuado, idioma, hashtags y declaraciones de IA.

## APIs oficiales
### YouTube Data API
- OAuth 2.0 inicial de la cuenta/canal; refresh token cifrado como secreto GitHub, no en logs ni repositorio.
- `videos.insert` para upload, `snippet.title`, `description`, `tags`, `status.publishAt` y `status.containsSyntheticMedia`.
- Quota y condiciones verificar al implementar (revisión 2026, cambios en noviembre). No repetir documentación antigua que restringía proyectos no auditados a privado: la API indica que esa limitación fue retirada.
- Sources: https://developers.google.com/youtube/data/reference/rest/v3/videos/insert ; https://developers.google.com/youtube/data/revision_history ; https://developers.google.com/youtube/data/reference/rest/v3/videos

### Instagram Graph API / Instagram Login
- Requiere cuenta profesional Creator/Business y permisos de publicación; crear media container Reels, esperar procesamiento y llamar `media_publish`.
- Almacenar tokens de modo seguro, gestionar caducidad y permisos. Requiere probar tipo de cuenta y flujo exacto (Facebook Login vs Instagram Login).
- Sources: https://www.postman.com/meta/instagram/folder/830j7my/reels-publishing ; https://www.postman.com/meta/instagram/folder/1z5vxzu/instagram-api-with-instagram-login

### TikTok Content Posting API
- `video.publish`, consentimiento del usuario, review/audit y límites; clientes no auditados publican privado.
- **Importante:** política de TikTok desaconseja/prohíbe un cliente interno dedicado solo a subir a cuentas propias; no construir scraper ni bypass.
- Preferir plataforma autorizada de terceros (Buffer) con soporte real de autopublicación compatible; si no, notificación/confirmación.
- Source: https://developers.tiktok.com/docs/en/content-posting-api-get-started ; https://developers.tiktok.com/docs/en/content-sharing-guidelines

## Opción de coste mínimo: Buffer
- Compatible con YouTube Shorts, Instagram Reels y TikTok.
- Plan gratuito: hasta 3 canales, 10 publicaciones pendientes por canal (los slots se liberan al publicar).
- API GraphQL disponible en Free; 1 key, 1.000 solicitudes por canal/30 días. El endpoint de API consume URL HTTP(S) pública/accesible para medios, no subida directa binaria.
- Cuidado: no todos los posts permiten autopublish; biblioteca musical de TikTok/Instagram puede necesitar intervención.
- Sources: https://support.buffer.com/articles/what-is-buffers-api-GtIYIQilz5 ; https://buffer.com/pricing ; https://support.buffer.com/articles/supported-channels-LM3P7Y4zsp ; https://support.buffer.com/articles/attaching-images-videos-and-other-media-to-your-posts-eudySt0TnS
- Alternative Metricool: API en Advanced/Custom, no Free o Starter. Source https://help.metricool.com/es/guia-basica-para-la-integracion-con-la-api-r97af

## Propuesta de contrato de metadatos (NO implementado)
`publishing/<episode_id>.json`:
- `episode_id`, `asset_path`, `qc.ready_for_publish`, `sources_url_list`, `rights_check`, `synthetic_disclosure`.
- `youtube`: `title`, `description`, `tags[]`, `publish_at`, `privacy_status`, `contains_synthetic_media`.
- `instagram`: `caption`, `hashtags[]`, `cover_image_path`, `publish_at`.
- `tiktok`: `caption`, `hashtags[]`, `is_aigc`, `privacy_level`, `publish_at`.
- `platform_status`: idempotencia, post_id por red, último error y fecha de publicación. No regenerar publicación ya enviada.

## Requisitos editoriales y de cumplimiento
- Verificación factual + URLs para cada afirmación; ser claro con documentos ilustrativos/recreaciones.
- Cuidado de victims/personas reales, violencia no gráfica, titular no engañoso.
- Declarar IA cuando corresponda y evitar contenido repetitivo sin valor editorial sustantivo.
- Fuentes YouTube: https://support.google.com/youtube/answer/6162278 ; https://support.google.com/youtube/answer/1311392 ; https://support.google.com/youtube/answer/14328491

## Próximas fases sin gasto
1. Claude continúa primer vídeo y exporta MP4 + manifest.
2. ChatGPT implementa módulo **editorial y metadatos**, separado del motor.
3. Después conexión OAuth/Buffer desde iPhone con consentimiento de Luis y una prueba en privado.
4. No publicar automáticamente casos reales antes de verificar claims y auditoría legal/editorial.
