# YouTube Autopilot — Director editorial

Este módulo construirá guiones y storyboards de documentales ficticios de fauna (Pokémon) para Shorts de 30–60 segundos.

## Estado verificado (18-11-2026)

- `.github/workflows/main.yml` genera guiones con Gemini; **no se modifica aquí**.
- La generación de storyboards estructurados todavía no está implementada.
- `video_engine/` pertenece al equipo de Claude y no se modifica aquí.

## Responsabilidades

1. Elegir un concepto narrativo con gancho en los primeros dos segundos.
2. Preparar narración en español (sin presentar la biología inventada como hechos).
3. Diseñar escenas y prompts visuales en inglés, con cámara, acción, luz y composición definidos.
4. Reducir escenas con alto riesgo de fallo de generación.
5. Preservar identidad visual, continuidad y duración de plano.
6. Validar el storyboard antes de entregarlo a `video_engine/`.

## Contrato de intercambio

Entrada propuesta para el motor: `storyboards/<episode_id>.json`.

Versión del contrato vigente: `1.0.0` (esquema de `feature/video-engine`, validado preliminarmente). Mejoras opcionales v1.1.0 pendientes de implementación por ambos agentes.

Storyboards piloto:
- `storyboards/2026-11-18-pikachu-bosque-01.json`: 83 palabras; voz real TTS de 38,1 s según pruebas de Claude.
- `storyboards/2026-11-18-pikachu-bosque-02.json`: 98 palabras distribuidas en 6 segmentos; pendiente de prueba real en el motor.

Importante: distinguir duración solicitada al generador (`generation_duration_s`, generalmente 4, 6 u 8 segundos) de duración utilizada en el montaje (`timeline_duration_s`). El coste se estima sobre lo generado, no sobre el montaje.

## Normas de integración

- No cambiar `.github/workflows/main.yml` sin pruebas y acuerdo explícito entre módulos.
- No realizar llamadas de generación de vídeo ni gastar créditos desde este módulo.
- No escribir en `video_engine/`.
- Trabajar en la rama `feature/director` y fusionar mediante revisión.
- Los personajes Pokémon pueden implicar riesgos de propiedad intelectual; respetar los filtros del proveedor y no prometer monetización.
