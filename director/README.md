# YouTube Autopilot — Dirección editorial (true crime 3D)

**CAMBIO DE TEMÁTICA — 18/11/2026:** el canal abandona los documentales ficticios de Pokémon. Nueva especialidad: **recreaciones narrativas en animación 3D de casos reales de homicidio y asesinato** para vídeos verticales cortos, con tono documental sobrio.

## Objetivo del canal
- Crear Shorts narrativos en 3D de 30–60 s sobre casos criminales reales investigados documentalmente.
- Mantener ritmo, claridad, calidad de iluminación, composición y movimiento cinematográfico.
- Separar siempre **hechos verificables**, **alegaciones/hipótesis** y **reconstrucciones dramáticas**.
- Identificar visualmente o en descripción que la animación es una recreación y no una grabación real.
- Evitar gore, exaltación del agresor, instrucciones de violencia, acusaciones no corroboradas, imágenes íntimas y detalles que expongan a víctimas o familiares.
- Preferir casos públicamente documentados; usar lenguaje que refleje el estado judicial (investigado, acusado, condenado) y las fuentes disponibles.
- No inventar nombres, fechas, pruebas ni confesiones. Ante falta de fuentes fiables o dudas materiales, bloquear la publicación.

## Responsabilidades del director (ChatGPT)
1. Investigación y fichas de fuentes con URLs, fechas y grado de fiabilidad; fuentes de primera mano cuando estén disponibles.
2. Redacción narrativa con gancho, sin sensacionalismo ni afirmaciones no respaldadas.
3. Storyboards basados en planos 3D originales: entornos, personajes no identificables cuando proceda, objetos, iluminación, cámara y continuidad.
4. Prompts visuales en inglés y narración en español.
5. Revisión editorial automática: exactitud, atribución de testimonios, consentimiento/privacidad, no explotación, riesgo de difamación, consistencia visual.
6. Entrega de `storyboards/<episode_id>.json` al motor audiovisual, tras validación.

## Estado técnico
- `.github/workflows/main.yml` todavía es el prototipo antiguo de Pokémon y **no debe usarse para publicar contenido nuevo**. Requiere migración controlada y pruebas.
- `video_engine/` y `.github/workflows/video-engine.yml` son responsabilidad de Claude. El pipeline de voz/FFmpeg/Whisper es reutilizable, con nuevos personajes y estilo 3D.
- El esquema v1.0.0 es funcional para clips de prueba, pero necesita anexos de investigación, atribución y estatus de reconstrucción para true crime; coordinar v1.1.x con Claude.
- Los archivos `storyboards/*pikachu*.json` son **pilotos históricos archivados lógicamente**, no material para nuevos episodios ni publicaciones.

## Protocolo editorial
Ver `director/EDITORIAL_POLICY.md` y `director/TRUE_CRIME_PROMPT.md` (formato híbrido: 3D + 1–2 planos de investigación 2D). No producir historias de crímenes reales sin referencias suficientes. Los visuales 3D deben ser reconocibles como recreaciones, no manipular al espectador haciéndolos pasar por evidencia.

## Contrato técnico
- Intercambio: `storyboards/<episode_id>.json`.
- Mantener compatibilidad de duraciones `generation_duration_s` y `timeline_duration_s` y segmentación por `start_s` cuando se implemente v1.1.0.
- No ejecutar proveedores de pago ni cambiar `main.yml` antes de aprobar y comprobar migración.
- Trabajo del director en `feature/director`, motor audiovisual en `feature/video-engine`.
