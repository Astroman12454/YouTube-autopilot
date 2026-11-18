# ORYNAX — Distribuidor multicanal

**Rama aislada:** `feature/publisher`. No modifica `main.yml` ni `video_engine/`.

## Estado
- Investigación concluida: Buffer tiene API GraphQL gratuita para conectar YouTube Shorts, TikTok e Instagram Reels.
- Implementado: `buffer_check.py` consulta de solo lectura para identificar organizaciones/canales conectados.
- Workflow manual sin posibilidad de publicar: `.github/workflows/buffer-connection-check.yml`.
- No existe aún una clave `BUFFER_API_KEY` en nuestro entorno conocida por este módulo; el usuario deberá conectarla como **GitHub Actions secret** cuando tenga cuenta de Buffer.
- **NO** hay código que programe, suba o publique vídeos: etapa posterior a conexión, alojar el MP4 en una URL pública HTTPS, verificación editorial y consentimiento explícito de prueba.

## Pasos para conectar (desde iPhone)
1. Crear cuenta Free en https://buffer.com/ y conectar las tres cuentas sociales con OAuth (nunca enviar contraseñas al chat).
2. Crear una API key personal en https://publish.buffer.com/settings/api con permisos mínimos necesarios. La clave tiene expiración configurable (7 días–1 año).
3. Guardarla directamente en GitHub → Settings → Secrets and variables → Actions → New repository secret, nombre exacto `BUFFER_API_KEY`.
4. Tras fusionar/testear esta rama, ejecutar manualmente Actions → ORYNAX - Buffer Connection Check, sin publicar.

## Diseño futuro
- Entradas: MP4 `final.mp4`, `manifest.json`, afirmaciones verificadas, metadatos por plataforma, identidad `ORYNAX`.
- Antes de publicar: `editorial_approved=true` y `technical_qc=true` por **controles independientes**, derechos, disclosure de IA y ausencia de duplicados.
- Almacenamiento intermedio: Cloudinary o R2 con URL HTTPS directa, pública y estable hasta publicación. Un enlace a GitHub privado no funciona con Buffer.
- Publicación: una mutación `createPost` por canal con el vídeo, metadatos y modalidad `addToQueue` o `customScheduled`. En Instagram indicar `metadata.instagram.type=reel`.
- Control posterior: verificar resultado en la red; no interpretar la creación de un post en Buffer como que ya está publicado.

Fuentes oficiales:
- https://developers.buffer.com/guides/getting-started.html
- https://developers.buffer.com/examples/create-video-post.html
- https://developers.buffer.com/guides/hosting-media.html
- https://support.buffer.com/en-us/articles/using-youtube-shorts-with-buffer-Jl8iR6jIck
- https://developers.buffer.com/guides/integrations/mcp.html

## Seguridad
Nunca escribir `BUFFER_API_KEY` en README, JSON, código o logs. No desactivar revisiones editoriales para acelerar el lanzamiento.
